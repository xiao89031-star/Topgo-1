export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  permissions: string[];
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  code?: string;
  requiredPermission?: string;
}

let inMemoryAuthToken: string | null = null;
let inMemoryUserToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setInMemoryUserToken(token: string | null): void {
  inMemoryUserToken = token;
}

export function getInMemoryUserToken(): string | null {
  return inMemoryUserToken;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, token = inMemoryAuthToken } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    if (text) {
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsed = { error: text };
      }
    }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof parsed.error === 'string' ? parsed.error : `Request failed (${res.status})`,
        code: typeof parsed.code === 'string' ? parsed.code : undefined,
        requiredPermission:
          typeof parsed.requiredPermission === 'string' ? parsed.requiredPermission : undefined,
      };
    }
    return {
      ok: true,
      status: res.status,
      data: parsed as unknown as T,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error connecting to TopGo backend.',
    };
  }
}

export async function userApiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<ApiResult<T>> {
  return apiRequest<T>(path, {
    ...options,
    token: options.token !== undefined ? options.token : inMemoryUserToken,
  });
}
