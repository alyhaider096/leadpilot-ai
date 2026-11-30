import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const emailSchema = z.string().trim().email();

export interface EmailValidationResult {
  email: string;
  valid: boolean;
  reason?: string;
}

@Injectable()
export class EmailValidationService {
  validate(email: unknown): EmailValidationResult {
    if (typeof email !== 'string') {
      return { email: '', valid: false, reason: 'Email must be a string.' };
    }

    const normalized = email.trim();
    const result = emailSchema.safeParse(normalized);
    if (!result.success) {
      return {
        email: normalized,
        valid: false,
        reason: 'Email address has invalid syntax.',
      };
    }

    return { email: result.data, valid: true };
  }
}
