import { Module } from '@nestjs/common';
import { EmailValidationController } from './email-validation.controller';
import { EmailValidationService } from './email-validation.service';
import { DnsValidationModule } from '../dns-validation/dns-validation.module';

@Module({
  imports: [DnsValidationModule],
  controllers: [EmailValidationController],
  providers: [EmailValidationService],
  exports: [EmailValidationService],
})
export class EmailValidationModule {}
