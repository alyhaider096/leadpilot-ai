import { Module } from '@nestjs/common';
import { DnsValidationModule } from '../dns-validation/dns-validation.module';
import { AgentsController } from './agents.controller';
import { EmailVerificationAgent } from './email-verification.agent';

@Module({
  imports: [DnsValidationModule],
  controllers: [AgentsController],
  providers: [EmailVerificationAgent],
  exports: [EmailVerificationAgent],
})
export class AgentsModule {}
