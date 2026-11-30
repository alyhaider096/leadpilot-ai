import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DnsValidationService } from '../dns-validation/dns-validation.service';

const emailSchema = z.string().trim().email();

export interface EmailValidationResult {
  email: string;
  valid: boolean;
  checks: { syntax: boolean; mx: boolean | null };
  reason?: string;
}

@Injectable()
export class EmailValidationService {
  constructor(private readonly dns: DnsValidationService) {}

  async validate(email: unknown): Promise<EmailValidationResult> {
    if (typeof email !== 'string') {
      return {
        email: '',
        valid: false,
        checks: { syntax: false, mx: null },
        reason: 'Email must be a string.',
      };
    }

    const normalized = email.trim();
    const syntax = emailSchema.safeParse(normalized);
    if (!syntax.success) {
      return {
        email: normalized,
        valid: false,
        checks: { syntax: false, mx: null },
        reason: 'Email address has invalid syntax.',
      };
    }

    const domain = syntax.data.slice(syntax.data.lastIndexOf('@') + 1);
    const mx = await this.dns.checkMx(domain);
    return {
      email: syntax.data,
      valid: mx.valid === true,
      checks: { syntax: true, mx: mx.valid },
      ...(mx.reason ? { reason: mx.reason } : {}),
    };
  }
}
