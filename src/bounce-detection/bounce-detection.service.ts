import { Injectable } from '@nestjs/common';
import { z } from 'zod';

export const bounceEventSchema = z.object({
  action: z.enum(['failed', 'delayed', 'delivered']),
  enhancedStatus: z.string().regex(/^[245]\.\d{1,3}\.\d{1,3}$/).optional(),
  smtpCode: z.number().int().refine((value) => /^[245]\d{2}$/.test(String(value)), 'Use a 2xx, 4xx, or 5xx SMTP code').optional(),
  diagnostic: z.string().trim().max(1000).optional(),
});

export type BounceEvent = z.infer<typeof bounceEventSchema>;
export type BounceClassification = 'hard' | 'soft' | 'blocked' | 'delivered' | 'unknown';
export type BounceAction = 'suppress_address' | 'pause_and_review' | 'wait_for_provider' | 'none';

export interface BounceResult {
  classification: BounceClassification;
  nextAction: BounceAction;
  reason: string;
  appResendAllowed: false;
  signals: Pick<BounceEvent, 'action' | 'enhancedStatus' | 'smtpCode'>;
}

@Injectable()
export class BounceDetectionService {
  classify(event: BounceEvent): BounceResult {
    const { action, enhancedStatus, smtpCode } = bounceEventSchema.parse(event);
    const enhancedClass = enhancedStatus?.[0];
    const smtpClass = smtpCode === undefined ? undefined : String(smtpCode)[0];
    const signals = { action, enhancedStatus, smtpCode };
    const result = (
      classification: BounceClassification,
      nextAction: BounceAction,
      reason: string,
    ): BounceResult => ({ classification, nextAction, reason, appResendAllowed: false, signals });

    if (enhancedClass && smtpClass && enhancedClass !== smtpClass) {
      return result('unknown', 'pause_and_review', 'SMTP and enhanced status classes conflict. Review the original provider event.');
    }

    if (action === 'delivered') {
      return enhancedClass === '4' || enhancedClass === '5' || smtpClass === '4' || smtpClass === '5'
        ? result('unknown', 'pause_and_review', 'Delivery action conflicts with a failure code.')
        : result('delivered', 'none', 'The submitted delivery notification reports delivery, not an inbox read.');
    }

    if (action === 'delayed') {
      return enhancedClass === '5' || smtpClass === '5'
        ? result('unknown', 'pause_and_review', 'Delay action conflicts with a permanent failure code.')
        : result('soft', 'wait_for_provider', 'Delivery is delayed; the provider may still retry. Do not resend from the app.');
    }

    if (enhancedClass === '2' || smtpClass === '2') {
      return result('unknown', 'pause_and_review', 'Failure action conflicts with a success code.');
    }
    if (enhancedStatus && /^5\.1\.(1|2|3|6)$/.test(enhancedStatus)) {
      return result('hard', 'suppress_address', 'The provider reports a permanently invalid destination address.');
    }
    if (enhancedStatus && /^[45]\.2\.2$/.test(enhancedStatus)) {
      return result('soft', 'pause_and_review', 'The recipient mailbox is full. Review before any later retry.');
    }
    if (enhancedStatus && /^[45]\.7\./.test(enhancedStatus)) {
      return result('blocked', 'pause_and_review', 'A policy or security rule refused delivery; this does not prove the address is invalid.');
    }
    if (enhancedClass === '4' || smtpClass === '4') {
      return result('soft', 'pause_and_review', 'The provider reports a temporary failure. Review before a new send.');
    }
    if (enhancedClass === '5' || smtpClass === '5') {
      return result('unknown', 'pause_and_review', 'A permanent failure was reported, but the address itself is not proven invalid.');
    }
    return result('unknown', 'pause_and_review', 'No usable delivery status code was supplied.');
  }
}
