import { Injectable, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './product.schema'; // адаптуй шляхи

@Injectable()
export class SalesdriveService {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
  ) {}

  async importProducts(): Promise<void> {
    const ymlUrl = process.env.SALESDRIVE_PRODUCTS;
    if (!ymlUrl) {
      throw new InternalServerErrorException(
        'SalesDrive products URL not configured',
      );
    }

    try {
      const response = await axios.get<string>(ymlUrl, {
        responseType: 'text',
      });
      const xmlData = response.data;

      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '',
      });

      const jsonObj = parser.parse(xmlData);

      const offers = jsonObj?.yml_catalog?.shop?.offers?.offer;

      if (!offers) {
        return;
      }

      const normalizedOffers = Array.isArray(offers) ? offers : [offers];

      for (const offer of normalizedOffers) {
        const categoryId = Number(offer.categoryId);
        const prod = {
          price: Number(offer.price) || 0,
          currencyId: offer.currencyId,
          name: offer.name,
          categoryId: categoryId ? String(categoryId) : null,
          vendor: offer.vendor,
          description: offer.description,
          url: offer.url,
          pictures: Array.isArray(offer.picture)
            ? offer.picture
            : offer.picture
              ? [offer.picture]
              : [],
          param: offer.param,
          available: offer.available === 'true' || offer.available === true,
        };

        await this.productModel.findOneAndUpdate(
          { id: offer.id },
          { ...prod, id: offer.id },
          { upsert: true, new: true },
        );
      }
    } catch (error) {
      console.error('Error in importProducts:', error);
      throw new InternalServerErrorException(
        'Failed to import and save products from YML',
      );
    }
  }
  async getProduct(productId: string) {
    try {
      const product = await this.productModel.findOne({ id: productId });
      return product;
    } catch (error) {
      throw error;
    }
  }
  async getPageProducts(
    pageNum: number,
  ): Promise<{ products: ProductDocument[]; totalPages: number }> {
    try {
      const pageSize = 100;
      const skip = (pageNum - 1) * pageSize;

      const totalCount = await this.productModel.countDocuments();

      const products = await this.productModel
        .find()
        .skip(skip)
        .limit(pageSize)
        .exec();

      const totalPages = Math.ceil(totalCount / pageSize);

      return { products, totalPages };
    } catch (error) {
      console.error('Error in getPageProducts:', error);
      throw error;
    }
  }

  async search(query: string): Promise<ProductDocument[]> {
    try {
      const pageSize = 25;

      const products = await this.productModel
        .find({ name: { $regex: query, $options: 'i' } })
        .limit(pageSize)
        .exec();

      return products;
    } catch (error) {
      console.error('Error in search:', error);
      throw error;
    }
  }
}
