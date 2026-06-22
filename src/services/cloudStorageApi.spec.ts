import { afterEach, describe, expect, it, vi } from 'vitest';
import { CloudStorageApiError, getRecords, login } from './cloudStorageApi';

const originalFetch = globalThis.fetch;

function stubFetch(handler: typeof fetch): void {
  globalThis.fetch = handler;
}

function jsonResponse(status: number, payload: unknown): Response {
  const response: Pick<Response, 'json' | 'ok' | 'status'> = {
    json: async () => payload,
    ok: status >= 200 && status < 300,
    status,
  };

  return response as Response;
}

describe('cloudStorageApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it('loads records from the API', async () => {
    stubFetch(vi.fn(async () => jsonResponse(200, { records: [] })));

    await expect(getRecords()).resolves.toEqual([]);
  });

  it('maps API errors into typed errors', async () => {
    stubFetch(
      vi.fn(async () => jsonResponse(401, { error: { code: 'INVALID_CREDENTIALS' } })),
    );

    await expect(login('admin', 'wrong')).rejects.toBeInstanceOf(CloudStorageApiError);
  });
});
