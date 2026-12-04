import { Module } from '@nestjs/common';
import { DnsValidationModule } from '../dns-validation/dns-validation.module';
import { AgentsController } from './agents.controller';
import { EmailVerificationAgent } from './email-verification.agent';
import { LocalModelService } from './local-model.service';
import { QualificationAgent } from './qualification.agent';

@Module({
  imports: [DnsValidationModule],
  controllers: [AgentsController],
  providers: [EmailVerificationAgent, LocalModelService, QualificationAgent],
  exports: [EmailVerificationAgent, LocalModelService, QualificationAgent],
})
export class AgentsModule {}
