import { Module } from '@nestjs/common';
import { EmailValidationController } from './email-validation.controller';
import { EmailValidationService } from './email-validation.service';
import { AgentsModule } from '../agents/agents.module';

@Module({
  imports: [AgentsModule],
  controllers: [EmailValidationController],
  providers: [EmailValidationService],
  exports: [EmailValidationService],
})
export class EmailValidationModule {}
