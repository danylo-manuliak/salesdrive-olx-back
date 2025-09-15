import { Module } from '@nestjs/common';
import { OlxService } from './olx.service';
import { OlxController } from './olx.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from 'src/salesdrive/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
  ],
  providers: [OlxService],
  controllers: [OlxController],
})
export class OlxModule {}
