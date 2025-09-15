import { Module } from '@nestjs/common';
import { SalesdriveModule } from './salesdrive/salesdrive.module';
import { OlxModule } from './olx/olx.module';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const uri = configService.get('MONGO_LINK');
        return {
          uri,
          dbName: 'salesdrive-db',
        };
      },
    }),
    SalesdriveModule,
    OlxModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
