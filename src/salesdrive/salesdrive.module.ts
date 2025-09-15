import { Module } from '@nestjs/common';
import { SalesdriveService } from './salesdrive.service';
import { SalesdriveController } from './salesdrive.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from './product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
  ],
  providers: [SalesdriveService],
  controllers: [SalesdriveController],
})
export class SalesdriveModule {}
