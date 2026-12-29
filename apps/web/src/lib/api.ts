import type { z } from 'zod';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === 'string') {
      return body.message;
    }
    if (Array.isArray(body.message)) {
      return body.message.join('. ');
    }
  } catch {
    // Not JSON, e.g. the proxy's error page while the API is down.
  }
  return FALLBACK_MESSAGE;
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  return response;
}

export async function getJson<T extends z.ZodType>(
  path: string,
  schema: T,
): Promise<z.infer<T>> {
  const response = await send(path);
  return schema.parse(await response.json());
}

export async function postJson<T extends z.ZodType>(
  path: string,
  body: unknown,
  schema: T,
): Promise<z.infer<T>> {
  const response = await send(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return schema.parse(await response.json());
}

export async function post(path: string): Promise<void> {
  await send(path, { method: 'POST' });
}

export async function del(path: string): Promise<void> {
  await send(path, { method: 'DELETE' });
}
