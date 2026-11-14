const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Envelope<T> = { data: T; meta?: Record<string, unknown> };
type Query = Record<string, string | number | boolean | null | undefined>;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Query;
  skipAuth?: boolean;
  signal?: AbortSignal;
};

const SESSION_KEY = 'ubuntupay.admin.session';

type StoredTokens = {
  accessToken: string;
  refreshToken: string;
  user?: unknown;
};

export function readStoredSession(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    if (!parsed?.accessToken || !parsed?.refreshToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredSession(tokens: StoredTokens): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(tokens));
}

export function clearStoredSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

function buildUrl(path: string, params?: Query): string {
  const url = `${BASE}${path}`;
  if (!params) return url;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query.set(key, String(value));
  }
  const serialized = query.toString();
  return serialized ? `${url}?${serialized}` : url;
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const stored = readStoredSession();
    if (!stored) return false;
    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: stored.refreshToken }),
      });
      if (!response.ok) return false;
      const payload = (await response.json()) as Envelope<{
        user: unknown;
        accessToken: string;
        refreshToken: string;
      }>;
      writeStoredSession({
        accessToken: payload.data.accessToken,
        refreshToken: payload.data.refreshToken,
        user: payload.data.user,
      });
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

function expireSession(): void {
  clearStoredSession();
  window.dispatchEvent(new Event('ubuntupay:session-expired'));
}

async function parseError(response: Response): Promise<ApiError> {
  let code = 'REQUEST_FAILED';
  let message = `The server returned ${response.status}.`;
  let details: unknown;
  try {
    const payload = (await response.json()) as { error?: { code?: string; message?: string; details?: unknown } };
    if (payload?.error) {
      code = payload.error.code ?? code;
      message = payload.error.message ?? message;
      details = payload.error.details;
    }
  } catch {
    // Non-JSON error bodies fall back to the generic message.
  }
  return new ApiError(response.status, code, message, details);
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const { method = 'GET', body, params, skipAuth, signal } = options;
  const send = async (allowRefresh: boolean): Promise<Response> => {
    const stored = readStoredSession();
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (!skipAuth && stored?.accessToken) headers.Authorization = `Bearer ${stored.accessToken}`;
    const response = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    if (response.status === 401 && allowRefresh && !skipAuth && stored?.refreshToken) {
      const refreshed = await refreshSession();
      if (refreshed) return send(false);
      expireSession();
    }
    return response;
  };

  const response = await send(true);
  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return { data: undefined as T };
  return (await response.json()) as Envelope<T>;
}

export const api = {
  get: <T>(path: string, params?: Query, signal?: AbortSignal) => request<T>(path, { params, signal }),
  post: <T>(path: string, body?: unknown, options: RequestOptions = {}) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: async (file: File): Promise<{ url: string; path: string; type: 'image' | 'video' }> => {
    const stored = readStoredSession();
    const form = new FormData();
    form.append('file', file);
    const send = async (allowRefresh: boolean): Promise<Response> => {
      const response = await fetch(buildUrl('/uploads'), {
        method: 'POST',
        headers: stored?.accessToken ? { Authorization: `Bearer ${stored.accessToken}` } : {},
        body: form,
      });
      if (response.status === 401 && allowRefresh) {
        const refreshed = await refreshSession();
        if (refreshed) return send(false);
        expireSession();
      }
      return response;
    };
    const response = await send(true);
    if (!response.ok) throw await parseError(response);
    return ((await response.json()) as Envelope<{ url: string; path: string; type: 'image' | 'video' }>).data;
  },
  download: async (path: string, fallbackName: string): Promise<void> => {
    const send = async (allowRefresh: boolean): Promise<Response> => {
      const stored = readStoredSession();
      const response = await fetch(buildUrl(path), {
        headers: stored?.accessToken ? { Authorization: `Bearer ${stored.accessToken}` } : {},
      });
      if (response.status === 401 && allowRefresh) {
        const refreshed = await refreshSession();
        if (refreshed) return send(false);
        expireSession();
      }
      return response;
    };
    const response = await send(true);
    if (!response.ok) throw await parseError(response);
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') ?? '';
    const match = /filename="?([^";]+)"?/.exec(disposition);
    const name = match?.[1] ?? fallbackName;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
