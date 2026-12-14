const assert = require('node:assert/strict');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { PrismaClient } = require('@prisma/client');
const { AppModule } = require('../dist/app.module');

async function main() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error'],
    abortOnError: false,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
  const prisma = new PrismaClient();
  const accounts = [];
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  async function request(path, method = 'GET', body, token) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, data: await response.json() };
  }
  try {
    const first = await request('/api/auth/register', 'POST', {
      email: `first-${suffix}@example.com`,
      password: 'TestPassword123!',
      businessName: 'First Studio',
    });
    const second = await request('/api/auth/register', 'POST', {
      email: `second-${suffix}@example.com`,
      password: 'TestPassword123!',
      businessName: 'Second Studio',
    });
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    accounts.push(first.data, second.data);
    assert.equal(
      (
        await request('/api/auth/login', 'POST', {
          email: `first-${suffix}@example.com`,
          password: 'wrong-password',
        })
      ).status,
      401,
    );
    assert.equal((await request('/api/auth/me')).status, 401);
    assert.equal(
      (await request('/api/auth/me', 'GET', undefined, first.data.accessToken))
        .status,
      200,
    );
    const profile = await request(
      '/api/business-profile',
      'PUT',
      {
        companyName: 'First Studio',
        description: 'We build appointment workflows.',
        website: null,
        targetGeographies: ['Dubai'],
        targetIndustries: ['Dental'],
        employeeMin: 2,
        employeeMax: 50,
        decisionMakerTitles: ['Owner'],
        exclusionNotes: null,
      },
      first.data.accessToken,
    );
    assert.equal(profile.status, 200);
    assert.equal(
      (
        await request(
          '/api/business-profile',
          'GET',
          undefined,
          second.data.accessToken,
        )
      ).data.profile,
      null,
    );
    const leadInput = {
      companyName: 'Example Dental',
      website: 'https://example.com',
      sourceUrl: 'https://example.com/appointments',
      observation: 'The site lists an appointment request form.',
      confidence: 'HYPOTHESIS',
    };
    const created = await request(
      '/api/leads',
      'POST',
      leadInput,
      first.data.accessToken,
    );
    assert.equal(created.status, 201);
    const id = created.data.lead.id;
    assert.equal(
      (await request('/api/leads', 'POST', leadInput, first.data.accessToken))
        .status,
      409,
    );
    assert.equal(
      (await request('/api/leads', 'GET', undefined, second.data.accessToken))
        .data.leads.length,
      0,
    );
    assert.equal(
      (
        await request(
          `/api/leads/${id}`,
          'GET',
          undefined,
          second.data.accessToken,
        )
      ).status,
      404,
    );
    assert.equal(
      (
        await request(
          `/api/leads/${id}`,
          'PATCH',
          { status: 'APPROVED' },
          second.data.accessToken,
        )
      ).status,
      404,
    );
    assert.equal(
      (
        await request(
          `/api/leads/${id}`,
          'PATCH',
          { status: 'APPROVED' },
          first.data.accessToken,
        )
      ).data.lead.status,
      'APPROVED',
    );
    assert.equal((await request('/api/agents/profiles')).status, 200);
    console.log(
      'Foundation smoke test passed: auth, profile, leads, duplicates, tenant isolation, agent profiles.',
    );
  } finally {
    for (const account of accounts) {
      await prisma.organization.deleteMany({
        where: { id: account.organization.id },
      });
      await prisma.user.deleteMany({ where: { id: account.user.id } });
    }
    await prisma.$disconnect();
    await app.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
