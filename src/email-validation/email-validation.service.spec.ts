import { EmailValidationService } from './email-validation.service';

describe('EmailValidationService', () => {
  const service = new EmailValidationService();

  it('accepts and trims a valid address', () => {
    expect(service.validate('  person@example.com  ')).toEqual({
      email: 'person@example.com',
      valid: true,
    });
  });

  it.each(['personexample.com', 'person@', 'person@invalid_domain.com'])(
    'rejects malformed address %s',
    (email) => expect(service.validate(email).valid).toBe(false),
  );

  it('rejects a non-string value', () => {
    expect(service.validate(null)).toEqual({
      email: '',
      valid: false,
      reason: 'Email must be a string.',
    });
  });
});
