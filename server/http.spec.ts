// @vitest-environment node
import { request } from 'http';
import type { Server } from 'http';
import type { AddressInfo } from 'net';
import { describe, expect, it } from 'vitest';
import { createTestDatabase, seedAdminUser } from './db';
import { createApp } from './http';

interface HttpResult {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

function getServerPort(server: Server): number {
  const address = server.address() as AddressInfo | null;
  return address?.port ?? 0;
}

function requestJson(port: number, path: string, options: RequestOptions = {}): Promise<HttpResult> {
  const bodyText = options.body === undefined ? '' : JSON.stringify(options.body);

  return new Promise((resolve, reject) => {
    const clientRequest = request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method: options.method ?? 'GET',
        headers: {
          ...(bodyText
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(bodyText).toString(),
              }
            : {}),
          ...(options.headers ?? {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });
        response.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({
            statusCode: response.statusCode ?? 0,
            headers: response.headers,
            body: text ? (JSON.parse(text) as unknown) : null,
          });
        });
      },
    );

    clientRequest.on('error', reject);

    if (bodyText) {
      clientRequest.write(bodyText);
    }

    clientRequest.end();
  });
}

function firstCookie(headers: Record<string, string | string[] | undefined>): string {
  const header = headers['set-cookie'];

  if (Array.isArray(header)) {
    return header[0] ?? '';
  }

  return header ?? '';
}

describe('http api', () => {
  it('allows anonymous users to read records', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);

    try {
      const response = await requestJson(getServerPort(server), '/api/records');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual({ records: [] });
    } finally {
      server.close();
    }
  });

  it('requires login for writes', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);

    try {
      const response = await requestJson(getServerPort(server), '/api/records', {
        method: 'POST',
        body: {},
      });

      expect(response.statusCode).toBe(401);
      expect(response.body).toEqual({ error: { code: 'AUTH_REQUIRED' } });
    } finally {
      server.close();
    }
  });

  it('logs in and creates a record', async () => {
    const db = createTestDatabase();
    seedAdminUser(db, { username: 'admin', password: 'secret123' });
    const app = createApp(db);
    const server = app.listen(0);

    try {
      const port = getServerPort(server);
      const login = await requestJson(port, '/api/auth/login', {
        method: 'POST',
        body: { username: 'admin', password: 'secret123' },
      });
      const create = await requestJson(port, '/api/records', {
        method: 'POST',
        headers: {
          Cookie: firstCookie(login.headers),
        },
        body: {
          name: 'A',
          region: 'domestic',
          deviceTargetSales: 1000,
          paidDeviceCount: 100,
          deviceSurvivalRate: 0.8,
          cloudPrice: 10,
          cloudCostRate: 0.55,
          feeRate: 0.005,
          refundRate: 0.02,
          note: '',
        },
      });

      expect(login.statusCode).toBe(200);
      expect(create.statusCode).toBe(201);
    } finally {
      server.close();
    }
  });
});
