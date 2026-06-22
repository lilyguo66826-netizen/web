import express, { type NextFunction, type Request, type Response } from 'express';
import type { AuthUser, CloudStorageRecordInput, Region } from '../src/domain/cloudStorageMetrics.js';
import { createSession, deleteSession, findUserByCredentials, getSessionUser } from './authRepository.js';
import type { AppDatabase } from './db.js';
import {
  createRecord,
  duplicateRecord,
  listRecordVersions,
  listRecords,
  overwriteRecord,
} from './recordsRepository.js';
import { getCookieValue } from './security.js';

const SESSION_COOKIE = 'gyl_session';

interface AuthedRequest extends Request {
  user: AuthUser;
}

function isRegion(value: unknown): value is Region {
  return value === 'domestic' || value === 'overseas';
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function parseRecordInput(body: unknown): CloudStorageRecordInput {
  const input = body as Partial<Record<keyof CloudStorageRecordInput, unknown>>;
  const region = input.region;

  if (!isRegion(region)) {
    throw new Error('INVALID_REGION');
  }

  const name = readString(input.name).trim();

  if (name.length === 0) {
    throw new Error('INVALID_NAME');
  }

  return {
    name,
    region,
    deviceTargetSales: readNumber(input.deviceTargetSales),
    paidDeviceCount: readNumber(input.paidDeviceCount),
    deviceSurvivalRate: readNumber(input.deviceSurvivalRate),
    cloudPrice: readNumber(input.cloudPrice),
    cloudCostRate: readNumber(input.cloudCostRate),
    feeRate: readNumber(input.feeRate),
    refundRate: readNumber(input.refundRate),
    note: readString(input.note),
  };
}

function sendError(response: Response, status: number, code: string): void {
  response.status(status).json({ error: { code } });
}

function getErrorCode(error: unknown): string {
  return error instanceof Error ? error.message : 'INVALID_INPUT';
}

export function createApp(db: AppDatabase): express.Express {
  const app = express();
  app.use(express.json());

  function readUser(request: Request): AuthUser | null {
    return getSessionUser(db, getCookieValue(request.headers.cookie, SESSION_COOKIE));
  }

  function requireAuth(request: Request, response: Response, next: NextFunction): void {
    const user = readUser(request);

    if (!user) {
      sendError(response, 401, 'AUTH_REQUIRED');
      return;
    }

    (request as AuthedRequest).user = user;
    next();
  }

  app.get('/api/auth/me', (request, response) => {
    response.json({ user: readUser(request) });
  });

  app.post('/api/auth/login', (request, response) => {
    const body = request.body as Partial<{ username: unknown; password: unknown }>;
    const user = findUserByCredentials(db, readString(body.username), readString(body.password));

    if (!user) {
      sendError(response, 401, 'INVALID_CREDENTIALS');
      return;
    }

    const session = createSession(db, user.id);
    response.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(session.token)}; HttpOnly; Path=/; SameSite=Lax; Expires=${new Date(
        session.expiresAt,
      ).toUTCString()}`,
    );
    response.json({ user });
  });

  app.post('/api/auth/logout', (request, response) => {
    deleteSession(db, getCookieValue(request.headers.cookie, SESSION_COOKIE));
    response.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`,
    );
    response.json({ ok: true });
  });

  app.get('/api/records', (_request, response) => {
    response.json({ records: listRecords(db) });
  });

  app.get('/api/records/:id/versions', (request, response) => {
    response.json({ versions: listRecordVersions(db, request.params.id) });
  });

  app.post('/api/records', requireAuth, (request, response) => {
    try {
      const record = createRecord(db, (request as AuthedRequest).user.id, parseRecordInput(request.body));
      response.status(201).json({ record });
    } catch (error) {
      sendError(response, 400, getErrorCode(error));
    }
  });

  app.post('/api/records/:id/overwrite', requireAuth, (request, response) => {
    try {
      const body = request.body as Partial<{ expectedLatestVersionId: unknown; input: unknown }>;
      const codeInput = parseRecordInput(body.input);
      const record = overwriteRecord(
        db,
        (request as AuthedRequest).user.id,
        request.params.id,
        readString(body.expectedLatestVersionId),
        codeInput,
      );
      response.json({ record });
    } catch (error) {
      const code = getErrorCode(error);
      sendError(response, code === 'VERSION_CONFLICT' ? 409 : 400, code);
    }
  });

  app.post('/api/records/:id/duplicate', requireAuth, (request, response) => {
    try {
      const body = request.body as Partial<{ expectedLatestVersionId: unknown; input: unknown }>;
      const record = duplicateRecord(
        db,
        (request as AuthedRequest).user.id,
        request.params.id,
        readString(body.expectedLatestVersionId),
        parseRecordInput(body.input),
      );
      response.status(201).json({ record });
    } catch (error) {
      const code = getErrorCode(error);
      sendError(response, code === 'VERSION_CONFLICT' ? 409 : 400, code);
    }
  });

  return app;
}
