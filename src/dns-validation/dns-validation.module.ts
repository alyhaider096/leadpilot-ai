import { Module } from '@nestjs/common';
import { resolveMx } from 'node:dns/promises';
import { DnsValidationService, MX_RESOLVER } from './dns-validation.service';

@Module({
  providers: [
    DnsValidationService,
    { provide: MX_RESOLVER, useValue: resolveMx },
  ],
  exports: [DnsValidationService],
})
export class DnsValidationModule {}
