import { EmailValidationService } from './email-validation.service';
import { DnsValidationService } from '../dns-validation/dns-validation.service';

describe('EmailValidationService', () => {
  const dns = { checkMx: jest.fn() } as unknown as DnsValidationService;
  const service = new EmailValidationService(dns);

  beforeEach(() => jest.clearAllMocks());

  it('accepts an address with valid syntax and MX records', async () => {
    jest.spyOn(dns, 'checkMx').mockResolvedValue({ valid: true });
    expect(await service.validate('  person@example.com  ')).toEqual({
      email: 'person@example.com',
      valid: true,
      checks: { syntax: true, mx: true },
    });
    expect(dns.checkMx).toHaveBeenCalledWith('example.com');
  });

  it.each(['personexample.com', 'person@', 'person@invalid_domain.com'])(
    'rejects malformed address %s',
    async (email) => {
      expect((await service.validate(email)).valid).toBe(false);
      expect(dns.checkMx).not.toHaveBeenCalled();
    },
  );

  it('rejects a non-string value', async () => {
    expect(await service.validate(null)).toEqual({
      email: '',
      valid: false,
      checks: { syntax: false, mx: null },
      reason: 'Email must be a string.',
    });
  });

  it('rejects a domain without MX records', async () => {
    jest.spyOn(dns, 'checkMx').mockResolvedValue({
      valid: false,
      reason: 'Domain has no MX records.',
    });
    expect(await service.validate('person@example.com')).toEqual({
      email: 'person@example.com',
      valid: false,
      checks: { syntax: true, mx: false },
      reason: 'Domain has no MX records.',
    });
  });

  it('reports temporary DNS failure separately from an invalid domain', async () => {
    jest.spyOn(dns, 'checkMx').mockResolvedValue({
      valid: null,
      reason: 'DNS lookup unavailable after retries.',
    });
    expect(await service.validate('person@example.com')).toMatchObject({
      valid: false,
      checks: { syntax: true, mx: null },
    });
  });
});
