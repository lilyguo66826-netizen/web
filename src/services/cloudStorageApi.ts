import type {
  AuthUser,
  CloudStorageRecord,
  CloudStorageRecordInput,
  CloudStorageRecordVersion,
} from '@/domain/cloudStorageMetrics';

interface ApiErrorPayload {
  error?: {
    code?: string;
  };
}

interface RecordsResponse {
  records: CloudStorageRecord[];
}

interface RecordResponse {
  record: CloudStorageRecord;
}

interface VersionsResponse {
  versions: CloudStorageRecordVersion[];
}

interface AuthResponse {
  user: AuthUser | null;
}

export class CloudStorageApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & ApiErrorPayload;

  if (!response.ok) {
    throw new CloudStorageApiError(response.status, payload.error?.code ?? 'REQUEST_FAILED');
  }

  return payload;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(path, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });

    return await readJson<T>(response);
  } catch (error) {
    if (error instanceof CloudStorageApiError) {
      throw error;
    }

    throw new CloudStorageApiError(0, 'NETWORK_ERROR');
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await request<AuthResponse>('/api/auth/me');
  return response.user;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const response = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

  if (!response.user) {
    throw new CloudStorageApiError(401, 'INVALID_CREDENTIALS');
  }

  return response.user;
}

export async function logout(): Promise<void> {
  await request<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function getRecords(): Promise<CloudStorageRecord[]> {
  const response = await request<RecordsResponse>('/api/records');
  return response.records;
}

export async function getRecordVersions(recordId: string): Promise<CloudStorageRecordVersion[]> {
  const response = await request<VersionsResponse>(`/api/records/${recordId}/versions`);
  return response.versions;
}

export async function createRecord(input: CloudStorageRecordInput): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>('/api/records', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.record;
}

export async function overwriteRecord(
  recordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>(`/api/records/${recordId}/overwrite`, {
    method: 'POST',
    body: JSON.stringify({
      expectedLatestVersionId,
      input,
    }),
  });
  return response.record;
}

export async function duplicateRecord(
  recordId: string,
  expectedLatestVersionId: string,
  input: CloudStorageRecordInput,
): Promise<CloudStorageRecord> {
  const response = await request<RecordResponse>(`/api/records/${recordId}/duplicate`, {
    method: 'POST',
    body: JSON.stringify({
      expectedLatestVersionId,
      input,
    }),
  });
  return response.record;
}
