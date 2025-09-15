import { Controller, Get, Query, Param } from '@nestjs/common';
import { SalesdriveService } from './salesdrive.service';

@Controller('salesdrive')
export class SalesdriveController {
  constructor(private readonly salesdriveService: SalesdriveService) {}

  @Get('import')
  async importProducts() {
    await this.salesdriveService.importProducts();
    return { message: 'Products imported/updated successfully' };
  }

  @Get('page/:pageNum')
  async getPageProducts(@Param('pageNum') pageNum: number) {
    const products = await this.salesdriveService.getPageProducts(
      Number(pageNum),
    );
    return {
      page: Number(pageNum),
      count: products.products.length,
      totalPages: products.totalPages,
      products: products.products,
    };
  }

  @Get('search')
  async search(@Query('query') query: string) {
    const products = await this.salesdriveService.search(query);
    return {
      query,
      count: products.length,
      products,
    };
  }
}
