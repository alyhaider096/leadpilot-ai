const assert = require('node:assert/strict');
const { EmailVerificationAgent } = require('../dist/agents/email-verification.agent');

async function main() {
  let lookups = 0;
  const dns = {
    checkMx: async (domain) => {
      lookups++;
      assert.equal(domain, 'example.com');
      return { valid: true };
    },
  };
  const agent = new EmailVerificationAgent(dns);

  assert.deepEqual(await agent.run('  person@example.com  '), {
    email: 'person@example.com',
    valid: true,
    checks: { syntax: true, mx: true },
  });
  assert.equal(lookups, 1);

  const malformed = await agent.run('invalid-address');
  assert.equal(malformed.valid, false);
  assert.deepEqual(malformed.checks, { syntax: false, mx: null });
  assert.equal(lookups, 1, 'invalid syntax must not trigger DNS');

  dns.checkMx = async () => ({ valid: false, reason: 'Domain has no MX records.' });
  assert.deepEqual(await agent.run('person@example.com'), {
    email: 'person@example.com',
    valid: false,
    checks: { syntax: true, mx: false },
    reason: 'Domain has no MX records.',
  });

  dns.checkMx = async () => ({ valid: null, reason: 'DNS lookup unavailable after retries.' });
  const unavailable = await agent.run('person@example.com');
  assert.equal(unavailable.valid, false);
  assert.deepEqual(unavailable.checks, { syntax: true, mx: null });

  console.log('Email verification LangGraph integration passed');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
