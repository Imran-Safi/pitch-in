import type { z } from 'zod';

export async function getJson<T extends z.ZodType>(
  path: string,
  schema: T,
): Promise<z.infer<T>> {
  const response = await fetch(`/api${path}`);
  return schema.parse(await response.json());
}
