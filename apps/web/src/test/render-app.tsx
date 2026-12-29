import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { vi } from 'vitest';
import { routes } from '../routes.tsx';
import { system } from '../theme.ts';

type FakeResponse = { status: number; body?: unknown };
type FakeApi = Record<string, FakeResponse | (() => FakeResponse)>;

/**
 * Replaces `fetch` with canned API responses keyed by "METHOD /path", e.g. `'POST /api/auth/login'`.
 * A response can be a function, for data that changes during the test. Returns the mock so tests can
 * check what was sent.
 */
export function fakeApi(responses: FakeApi) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`;
    const entry = responses[key];
    if (!entry) {
      throw new Error(`No fake response for ${key}`);
    }
    const response = typeof entry === 'function' ? entry() : entry;
    return Promise.resolve(
      new Response(
        response.body === undefined ? null : JSON.stringify(response.body),
        { status: response.status },
      ),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function renderApp(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ChakraProvider>,
  );
}
