import { DnsValidationService, MxResolver } from './dns-validation.service';

describe('DnsValidationService', () => {
  const mxRecord = { exchange: 'mail.example.com', priority: 10 };
  let resolver: jest.MockedFunction<MxResolver>;
  let service: DnsValidationService;

  beforeEach(() => {
    resolver = jest.fn();
    service = new DnsValidationService(resolver);
  });

  afterEach(() => jest.useRealTimers());

  it('accepts MX records and caches the result for 24 hours', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00Z'));
    resolver.mockResolvedValue([mxRecord]);

    expect(await service.checkMx('EXAMPLE.COM')).toEqual({ valid: true });
    jest.setSystemTime(new Date('2026-01-01T23:00:00Z'));
    expect(await service.checkMx('example.com')).toEqual({ valid: true });
    expect(resolver).toHaveBeenCalledTimes(1);

    jest.setSystemTime(new Date('2026-01-02T01:00:00Z'));
    expect(await service.checkMx('example.com')).toEqual({ valid: true });
    expect(resolver).toHaveBeenCalledTimes(2);
  });

  it('rejects a domain with no usable MX records', async () => {
    resolver.mockResolvedValue([]);
    expect(await service.checkMx('example.com')).toEqual({
      valid: false,
      reason: 'Domain has no usable MX records.',
    });
  });

  it('retries a temporary DNS failure', async () => {
    jest.useFakeTimers();
    resolver
      .mockRejectedValueOnce(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' }))
      .mockResolvedValueOnce([mxRecord]);

    const pending = service.checkMx('example.com');
    await jest.advanceTimersByTimeAsync(1000);
    expect(await pending).toEqual({ valid: true });
    expect(resolver).toHaveBeenCalledTimes(2);
  });

  it('reports persistent DNS failures as unavailable', async () => {
    jest.useFakeTimers();
    resolver.mockRejectedValue(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' }));

    const pending = service.checkMx('example.com');
    await jest.advanceTimersByTimeAsync(7000);
    expect(await pending).toEqual({
      valid: null,
      reason: 'DNS lookup unavailable after retries.',
    });
    expect(resolver).toHaveBeenCalledTimes(4);
  });
});
