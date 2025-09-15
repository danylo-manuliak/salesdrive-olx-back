import { Injectable, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from 'src/salesdrive/product.schema';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as qs from 'qs';

@Injectable()
export class OlxService {
  private readonly apiUrl = 'https://api.olxgroup.com/advert/v1';
  private readonly apiKey = process.env.OLX_API_KEY;
  private readonly clientId = process.env.CLIENT_ID;
  private readonly clientSecret = process.env.CLIENT_SECRET;
  private readonly scope = process.env.SCOPE;

  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  private async getAccessToken(): Promise<string> {
    try {
      const data = qs.stringify({
        grant_type: 'client_credentials', 
        client_id: this.clientId,
        client_secret: this.clientSecret,
        scope: 'v2 read write', 
      });

      const response = await axios.post(
        'https://api.olxgroup.com/api/open/oauth/token', 
        data,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data.access_token;
    } catch (error) {
      console.error(
        'Помилка при отриманні токена OLX:',
        error.response?.data || error.message,
      );
      throw new InternalServerErrorException(
        'Не вдалося отримати токен доступу до OLX API',
      );
    }
  }

  async createProductFromDb(productId: string): Promise<any> {
    const product = await this.productModel.findOne({ id: productId }).exec();
    if (!product) {
      throw new InternalServerErrorException('Товар не знайдено у базі');
    }

    const productData = {
      title: product.name,
      description: product.description || '',
      price: {
        amount: product.price,
        currency: product.currencyId || 'UAH',
      },
      category: product.categoryId.toString(),
      images: product.pictures || [],
      attributes: {
        vendor: product.vendor || '',
        params: product.param.map((p) => ({ name: p.name, value: p['#text'] })),
      },
    };

    const accessToken = await this.getAccessToken();

    try {
      const response = await axios.post(this.apiUrl, productData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error: any) {
      console.error(
        'Помилка при створенні товару на OLX:',
        error.response?.data || error.message,
      );
      throw new InternalServerErrorException(
        'Не вдалося створити товар на OLX',
      );
    }
  }

  async createProductsFromDb(productIds: string[]): Promise<any[]> {
    const results: any[] = [];

    for (const productId of productIds) {
      try {
        const product = await this.productModel
          .findOne({ id: productId })
          .exec();
        if (!product) {
          console.warn(`Товар з id=${productId} не знайдено у базі`);
          results.push({ productId, status: 'not_found' });
          continue;
        }

        const accessToken = await this.getAccessToken();

        const productData = {
          title: product.name,
          description: product.description || '',
          price: {
            amount: product.price,
            currency: product.currencyId || 'UAH',
          },
          category: product.categoryId.toString(),
          images: product.pictures || [],
          attributes: {
            vendor: product.vendor || '',
            params: product.param.map((p) => ({
              name: p.name,
              value: p['#text'],
            })),
          },
        };

        const response = await axios.post(this.apiUrl, productData, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'X-API-KEY': this.apiKey,
            'Content-Type': 'application/json',
          },
        });

        results.push({
          productId,
          status: 'success',
          olxResponse: response.data,
        });
      } catch (error: any) {
        console.error(
          `Помилка при створенні товару id=${productId} на OLX:`,
          error.response?.data || error.message,
        );
        results.push({ productId, status: 'error', message: error.message });
      }
    }

    return results;
  }

  async updatePricesForOlx(
    productIds: string[],
    percentageChange: number,
  ): Promise<any[]> {
    const results = [];
    const products = await this.productModel
      .find({ id: { $in: productIds } })
      .exec();

    for (const product of products) {
      try {
        product.price = product.price * (1 + percentageChange / 100);
        await product.save();

        if (product.available) {
          const olxResponse = await this.createProductFromDb(product.id);
          results.push({
            productId: product.id,
            status: 'success',
            olxResponse,
          });
        } else {
          await this.deactivateProduct(product.id);
          results.push({ productId: product.id, status: 'removed' });
        }
      } catch (error: any) {
        results.push({
          productId: product.id,
          status: 'error',
          message: error.message,
        });
      }
    }

    return results;
  }

  async appendDescriptionForOlx(
    productIds: string[],
    additionalText: string,
  ): Promise<any[]> {
    const results = [];
    const products = await this.productModel
      .find({ id: { $in: productIds } })
      .exec();

    for (const product of products) {
      try {
        product.description =
          (product.description || '') + '\n' + additionalText;
        await product.save();

        if (product.available) {
          const olxResponse = await this.createProductFromDb(product.id);
          results.push({
            productId: product.id,
            status: 'success',
            olxResponse,
          });
        } else {
          await this.deactivateProduct(product.id);
          results.push({ productId: product.id, status: 'removed' });
        }
      } catch (error: any) {
        results.push({
          productId: product.id,
          status: 'error',
          message: error.message,
        });
      }
    }

    return results;
  }

  async publishProductsToOlx(productIds: string[]): Promise<any[]> {
    const results = [];
    const products = await this.productModel
      .find({ id: { $in: productIds } })
      .exec();

    for (const product of products) {
      try {
        if (!product.available) {
          await this.deactivateProduct(product.id);
          results.push({ productId: product.id, status: 'removed' });
          continue;
        }

        const olxResponse = await this.createProductFromDb(product.id);
        results.push({ productId: product.id, status: 'success', olxResponse });
      } catch (error: any) {
        results.push({
          productId: product.id,
          status: 'error',
          message: error.message,
        });
      }
    }

    return results;
  }

  async deactivateProduct(productId: string): Promise<void> {
    try {
      const product = await this.productModel.findOne({ id: productId }).exec();
      if (!product) {
        console.warn(`Товар з id=${productId} не знайдено у базі`);
        return;
      }

      const accessToken = await this.getAccessToken();
      await axios.post(
        `${this.apiUrl}/${productId}/deactivate`,
        {},
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'X-API-KEY': this.apiKey,
          },
        },
      );
      console.log(`Оголошення з id=${productId} деактивовано на OLX`);
    } catch (error: any) {
      console.error(
        `Помилка деактивації товару id=${productId} на OLX`,
        error.response?.data || error.message,
      );
    }
  }

  @Cron(CronExpression.EVERY_6_HOURS)
  async deactivateUnavailableProducts(): Promise<void> {
    const products = await this.productModel.find({ available: false }).exec();

    for (const product of products) {
      try {
        await this.deactivateProduct(product.id);
      } catch (error) {
        console.error(
          `Помилка деактивації товару id=${product.id} на OLX`,
          error,
        );
      }
    }
  }
}
