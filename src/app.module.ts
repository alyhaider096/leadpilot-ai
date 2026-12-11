import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmailValidationModule } from './email-validation/email-validation.module';
import { BounceDetectionModule } from './bounce-detection/bounce-detection.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    EmailValidationModule,
    BounceDetectionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
