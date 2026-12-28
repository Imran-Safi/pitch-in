import { HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import type { DataSource } from 'typeorm';
import { HealthController } from './health.controller.js';

function setup(query: () => Promise<unknown>) {
  const dataSource = { query: vi.fn(query) } as unknown as DataSource;
  const status = vi.fn();
  const res = { status } as unknown as Response;
  return { controller: new HealthController(dataSource), res, status };
}

describe('HealthController', () => {
  it('reports ok when the database answers', async () => {
    const { controller, res, status } = setup(() =>
      Promise.resolve([{ '?column?': 1 }]),
    );

    await expect(controller.check(res)).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
    expect(status).not.toHaveBeenCalled();
  });

  it('returns 503 when the database is unreachable', async () => {
    const { controller, res, status } = setup(() =>
      Promise.reject(new Error('ECONNREFUSED')),
    );

    await expect(controller.check(res)).resolves.toEqual({
      status: 'error',
      database: 'down',
    });
    expect(status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
  });
});
