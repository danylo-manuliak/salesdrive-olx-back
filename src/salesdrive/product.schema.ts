import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProductDocument = Product & Document;

@Schema({ timestamps: true })
export class Param {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  '#text': string;
}

const ParamSchema = SchemaFactory.createForClass(Param);

@Schema()
export class Product {
  @Prop({ type: Number, required: true })
  price: number;

  @Prop({ type: String, required: true })
  currencyId: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  categoryId: string;

  @Prop({ type: String, required: false })
  vendor: string;

  @Prop({ type: String, required: false })
  description: string;

  @Prop({ type: String, required: false })
  url: string;

  @Prop({ type: [String] })
  pictures: string[];

  @Prop({ type: [ParamSchema], default: [] })
  param: Param[];

  @Prop({ type: String, required: true, unique: true })
  id: string;

  @Prop({ type: Boolean, default: true })
  available: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
