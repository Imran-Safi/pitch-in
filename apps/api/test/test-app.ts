import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { RegisterInput, Role } from '@pitch-in/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export function newUser(overrides: Partial<RegisterInput> = {}): RegisterInput {
  return {
    name: 'Sam Volunteer',
    email: `sam-${randomUUID()}@example.com`,
    password: 'long enough',
    role: 'volunteer',
    ...overrides,
  };
}

export type TestAgent = ReturnType<typeof request.agent>;

/** A supertest agent that is signed in as a new user with this role. */
export async function signedInAs(
  app: INestApplication,
  role: Role,
  name = `Test ${role}`,
): Promise<TestAgent> {
  const agent = request.agent(app.getHttpServer());
  await agent
    .post('/api/auth/register')
    .send(newUser({ role, name }))
    .expect(201);
  return agent;
}

/** An ISO time `days` from now at `hour`:00 UTC. */
export function at(days: number, hour: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}
