import { Controller, Post, Body, Param } from '@nestjs/common';
import { OlxService } from './olx.service';

@Controller('olx')
export class OlxController {
  constructor(private readonly olxService: OlxService) {}

  @Post('create/:productId')
  async createProduct(@Param('productId') productId: string) {
    return await this.olxService.createProductFromDb(productId);
  }

  @Post('create-multiple')
  async createProducts(@Body('productIds') productIds: string[]) {
    return await this.olxService.createProductsFromDb(productIds);
  }

  @Post('update-prices')
  async updatePrices(
    @Body('productIds') productIds: string[],
    @Body('percentageChange') percentageChange: number,
  ) {
    return await this.olxService.updatePricesForOlx(
      productIds,
      percentageChange,
    );
  }
  @Post('append-description')
  async appendDescription(
    @Body('productIds') productIds: string[],
    @Body('additionalText') additionalText: string,
  ) {
    return await this.olxService.appendDescriptionForOlx(
      productIds,
      additionalText,
    );
  }

  @Post('publish')
  async publishProducts(@Body('productIds') productIds: string[]) {
    return await this.olxService.publishProductsToOlx(productIds);
  }
}
