import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { RegisterInput } from '@pitch-in/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

function newUser(overrides: Partial<RegisterInput> = {}): RegisterInput {
  return {
    name: 'Sam Volunteer',
    email: `sam-${randomUUID()}@example.com`,
    password: 'long enough',
    role: 'volunteer',
    ...overrides,
  };
}

describe('auth', () => {
  it('signs up, stays signed in through the cookie, and signs out', async () => {
    const agent = request.agent(app.getHttpServer());
    const user = newUser();

    const registered = await agent
      .post('/api/auth/register')
      .send(user)
      .expect(201);
    expect(registered.body).toEqual({
      id: expect.any(String),
      name: user.name,
      email: user.email,
      role: 'volunteer',
    });
    const cookie = registered.get('Set-Cookie')?.[0] ?? '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');

    await agent.get('/api/auth/me').expect(200, registered.body);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('logs in whatever the capitalisation of the email', async () => {
    const user = newUser();
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(user)
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: `  ${user.email.toUpperCase()} `,
        password: user.password,
      })
      .expect(200);
  });

  it('gives the same error for a wrong password as for an unknown email', async () => {
    const user = newUser();
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(user)
      .expect(201);

    const wrongPassword = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: user.email, password: 'not the password' })
      .expect(401);
    const unknownEmail = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: `nobody-${randomUUID()}@example.com`,
        password: 'not the password',
      })
      .expect(401);

    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('refuses a second account with the same email', async () => {
    const user = newUser();
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(user)
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ ...user, email: user.email.toUpperCase() })
      .expect(409);
  });

  it('rejects invalid sign-up data with a message for each field', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: '',
        email: 'not-an-email',
        password: 'short',
        role: 'admin',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      message: expect.arrayContaining([
        expect.stringContaining('Enter your name'),
        expect.stringContaining('Enter a valid email address'),
        expect.stringContaining('Use at least 8 characters'),
        expect.stringContaining('role'),
      ]),
    });
  });
});
