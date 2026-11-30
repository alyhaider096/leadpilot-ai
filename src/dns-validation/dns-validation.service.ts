import { Inject, Injectable } from '@nestjs/common';
import type { MxRecord } from 'node:dns';

export const MX_RESOLVER = 'MX_RESOLVER';
export type MxResolver = (domain: string) => Promise<MxRecord[]>;

export interface MxValidationResult {
  valid: boolean | null;
  reason?: string;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const RETRY_DELAYS_MS = [1000, 2000, 4000];

@Injectable()
export class DnsValidationService {
  private readonly cache = new Map<
    string,
    { result: MxValidationResult; expiresAt: number }
  >();

  constructor(@Inject(MX_RESOLVER) private readonly resolveMx: MxResolver) {}

  async checkMx(domain: string): Promise<MxValidationResult> {
    const key = domain.toLowerCase();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.result;
    if (cached) this.cache.delete(key);

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        const records = await this.resolveMx(key);
        const result: MxValidationResult = records.some(
          (record) => record.exchange && record.exchange !== '.',
        )
          ? { valid: true }
          : { valid: false, reason: 'Domain has no usable MX records.' };
        this.cache.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });
        return result;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === 'ENOTFOUND' || code === 'ENODATA') {
          const result = { valid: false, reason: 'Domain has no MX records.' };
          this.cache.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });
          return result;
        }
        if (attempt === RETRY_DELAYS_MS.length) {
          return { valid: null, reason: 'DNS lookup unavailable after retries.' };
        }
        await new Promise((resolve) =>
          setTimeout(resolve, RETRY_DELAYS_MS[attempt]),
        );
      }
    }

    return { valid: null, reason: 'DNS lookup unavailable after retries.' };
  }
}
