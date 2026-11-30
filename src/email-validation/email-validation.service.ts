import { Injectable } from '@nestjs/common';
import { EmailVerificationAgent } from '../agents/email-verification.agent';

export interface EmailValidationResult {
  email: string;
  valid: boolean;
  checks: { syntax: boolean; mx: boolean | null };
  reason?: string;
}

@Injectable()
export class EmailValidationService {
  constructor(private readonly agent: EmailVerificationAgent) {}

  async validate(email: unknown): Promise<EmailValidationResult> {
    return this.agent.run(email);
  }
}
