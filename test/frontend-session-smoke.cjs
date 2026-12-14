const assert = require('node:assert/strict');
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function main() {
  const base = process.env.LEADPILOT_FRONTEND_URL || 'http://127.0.0.1:3101';
  const prisma = new PrismaClient();
  let account;
  const email = `session-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  try {
    const register = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: base },
      body: JSON.stringify({
        email,
        password: 'TestPassword123!',
        businessName: 'Session Smoke Test',
      }),
    });
    assert.equal(register.status, 201);
    account = await register.json();
    assert.equal('accessToken' in account, false);
    const setCookie = register.headers.get('set-cookie');
    assert.match(setCookie, /leadpilot_session=/);
    assert.match(setCookie, /httponly/i);
    const cookie = setCookie.split(';')[0];
    const me = await fetch(`${base}/api/auth/me`, {
      headers: { Cookie: cookie },
    });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).organization.id, account.organization.id);
    assert.equal(
      (await fetch(`${base}/api/leads`, { headers: { Cookie: cookie } }))
        .status,
      200,
    );
    const logout = await fetch(`${base}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie, Origin: base },
    });
    assert.equal(logout.status, 200);
    assert.match(
      logout.headers.get('set-cookie'),
      /expires=Thu, 01 Jan 1970|max-age=0/i,
    );
    assert.equal((await fetch(`${base}/api/auth/me`)).status, 401);
    console.log(
      'Frontend session smoke test passed: registration, HTTP-only cookie, proxy, logout.',
    );
  } finally {
    if (account) {
      await prisma.organization.deleteMany({
        where: { id: account.organization.id },
      });
      await prisma.user.deleteMany({ where: { id: account.user.id } });
    }
    await prisma.$disconnect();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
