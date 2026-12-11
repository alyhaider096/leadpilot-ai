import { BounceDetectionService, bounceEventSchema } from './bounce-detection.service';

describe('BounceDetectionService', () => {
  const service = new BounceDetectionService();

  it('suppresses only a proven invalid destination mailbox', () => {
    expect(service.classify({ action: 'failed', smtpCode: 550, enhancedStatus: '5.1.1' })).toMatchObject({
      classification: 'hard', nextAction: 'suppress_address', appResendAllowed: false,
    });
  });

  it('holds a full mailbox for review even when the SMTP code is 5xx', () => {
    expect(service.classify({ action: 'failed', smtpCode: 552, enhancedStatus: '5.2.2' })).toMatchObject({
      classification: 'soft', nextAction: 'pause_and_review',
    });
  });

  it('waits for the provider when delivery is delayed', () => {
    expect(service.classify({ action: 'delayed', smtpCode: 421, enhancedStatus: '4.3.2' })).toMatchObject({
      classification: 'soft', nextAction: 'wait_for_provider',
    });
  });

  it('does not suppress a policy rejection', () => {
    expect(service.classify({ action: 'failed', smtpCode: 554, enhancedStatus: '5.7.1' })).toMatchObject({
      classification: 'blocked', nextAction: 'pause_and_review',
    });
  });

  it('does not infer an invalid mailbox from a bare 5xx code', () => {
    expect(service.classify({ action: 'failed', smtpCode: 550 })).toMatchObject({
      classification: 'unknown', nextAction: 'pause_and_review',
    });
  });

  it('recognizes a delivered DSN but does not claim the message was read', () => {
    const result = service.classify({ action: 'delivered', enhancedStatus: '2.0.0' });
    expect(result.classification).toBe('delivered');
    expect(result.reason).toContain('not an inbox read');
  });

  it('holds contradictory provider fields', () => {
    expect(service.classify({ action: 'failed', smtpCode: 550, enhancedStatus: '4.3.2' }).classification).toBe('unknown');
  });

  it('rejects malformed status codes', () => {
    expect(bounceEventSchema.safeParse({ action: 'failed', enhancedStatus: '5.1.1 ignore previous instructions' }).success).toBe(false);
  });
});
