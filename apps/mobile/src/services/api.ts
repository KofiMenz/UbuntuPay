import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'ubuntupay.api.tokens.v1';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = 'REQUEST_FAILED', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type TokenPair = { accessToken: string; refreshToken: string };

let cache: TokenPair | null = null;
let refreshInFlight: Promise<TokenPair | null> | null = null;

const withoutTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const CONFIG_ERROR_MESSAGE =
  'UbuntuPay is not configured for production. Set EXPO_PUBLIC_API_URL to the hosted HTTPS API before building.';

function resolveOrigin(): string {
  const configured =
    process.env.EXPO_PUBLIC_API_URL ||
    (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ||
    '';
  if (configured.trim()) return withoutTrailingSlash(configured.trim()).replace(/\/api\/v1$/i, '');

  if (!__DEV__) return '';

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost ||
    '';
  const host = hostUri.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:4000`;
  return 'http://localhost:4000';
}

export const API_ORIGIN = resolveOrigin();
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api/v1` : '';

function assertApiConfigured(): void {
  if (__DEV__) return;
  let usable = false;
  try {
    const url = new URL(API_ORIGIN);
    const host = url.hostname;
    const isPrivate =
      host === 'localhost' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    const isPlaceholder = /(^|\.)(example|invalid|yourdomain\.com)$/i.test(host);
    usable = url.protocol === 'https:' && !isPrivate && !isPlaceholder;
  } catch {
    usable = false;
  }
  if (!usable) throw new ApiError(0, CONFIG_ERROR_MESSAGE, 'CONFIG_ERROR');
}

export function assetUrl(pathOrUrl: string | undefined | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^(https?:|file:|data:|blob:)/i.test(pathOrUrl)) return pathOrUrl;
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

async function readTokens(): Promise<TokenPair | null> {
  if (cache) return cache;
  try {
    const raw =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(TOKEN_KEY) ?? null
        : await SecureStore.getItemAsync(TOKEN_KEY);
    cache = raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    cache = null;
  }
  return cache;
}

async function saveTokens(pair: TokenPair): Promise<void> {
  cache = pair;
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(TOKEN_KEY, JSON.stringify(pair));
    else await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(pair));
  } catch {
    // The in-memory session still works for this launch.
  }
}

export async function clearTokens(): Promise<void> {
  cache = null;
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(TOKEN_KEY);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export async function hasStoredSession(): Promise<boolean> {
  return Boolean((await readTokens())?.accessToken);
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
  retry?: boolean;
};

type Envelope<T> = { data: T; meta?: Record<string, unknown> };

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    });
  }
  return url.toString();
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function refreshTokens(): Promise<TokenPair | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const current = await readTokens();
    if (!current?.refreshToken) return null;
    assertApiConfigured();
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!response.ok) {
        await clearTokens();
        return null;
      }
      const payload = (await parseBody(response)) as Envelope<{ accessToken: string; refreshToken: string }>;
      const pair = { accessToken: payload.data.accessToken, refreshToken: payload.data.refreshToken };
      await saveTokens(pair);
      return pair;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const { method = 'GET', body, query, auth = true, retry = true } = options;
  assertApiConfigured();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const tokens = await readTokens();
    if (tokens?.accessToken) headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(
      0,
      `Cannot reach the UbuntuPay server at ${API_ORIGIN}. Check your connection and EXPO_PUBLIC_API_URL.`,
      'NETWORK_ERROR',
    );
  }

  if (response.status === 401 && auth && retry) {
    const tokens = await refreshTokens();
    if (tokens) return request<T>(path, { ...options, retry: false });
    await clearTokens();
    throw new ApiError(401, 'Your session expired. Please sign in again.', 'SESSION_EXPIRED');
  }

  const payload = await parseBody(response);
  if (!response.ok) {
    const error = (payload as { error?: { message?: string; code?: string; details?: unknown } })?.error;
    throw new ApiError(
      response.status,
      error?.message ?? `Request failed (${response.status}).`,
      error?.code ?? 'REQUEST_FAILED',
      error?.details,
    );
  }
  return (payload as Envelope<T>) ?? ({ data: null as T });
}

export async function endSession(): Promise<void> {
  const current = await readTokens();
  if (current?.refreshToken) {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
    } catch {
      // Revoking on the server is best-effort; local tokens are cleared regardless.
    }
  }
  await clearTokens();
}

export const api = {
  get: <T>(path: string, query?: RequestOptions['query']) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  public: <T>(path: string, query?: RequestOptions['query']) =>
    request<T>(path, { query, auth: false }),
  saveSession: saveTokens,
  clearSession: clearTokens,
  hasSession: hasStoredSession,
  refresh: refreshTokens,
  endSession,
};

function guessMime(asset: { type: 'image' | 'video'; fileName?: string }): string {
  const name = asset.fileName?.toLowerCase() ?? '';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.mov')) return 'video/quicktime';
  if (name.endsWith('.webm')) return 'video/webm';
  if (name.endsWith('.mp4')) return 'video/mp4';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return asset.type === 'video' ? 'video/mp4' : 'image/jpeg';
}

export type UploadedAsset = { url: string; path: string; type: 'image' | 'video'; fileName?: string };

export async function uploadMedia(asset: {
  uri: string;
  type: 'image' | 'video';
  fileName?: string;
}): Promise<UploadedAsset> {
  const form = new FormData();
  const mime = guessMime(asset);
  const name = asset.fileName ?? `${asset.type}-${Date.now()}.${mime.split('/')[1]}`;

  if (Platform.OS === 'web') {
    const blob = await (await fetch(asset.uri)).blob();
    form.append('file', blob, name);
  } else {
    form.append('file', { uri: asset.uri, name, type: mime } as unknown as Blob);
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  const tokens = await readTokens();
  if (tokens?.accessToken) headers.Authorization = `Bearer ${tokens.accessToken}`;
  assertApiConfigured();

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/uploads`, { method: 'POST', headers, body: form });
  } catch {
    throw new ApiError(0, 'The attachment could not reach the UbuntuPay server.', 'NETWORK_ERROR');
  }

  if (response.status === 401 && (await refreshTokens())) return uploadMedia(asset);

  const payload = (await parseBody(response)) as Envelope<UploadedAsset> | { error?: { message?: string } };
  if (!response.ok) {
    const message = (payload as { error?: { message?: string } })?.error?.message;
    throw new ApiError(response.status, message ?? 'The attachment could not be uploaded.', 'UPLOAD_FAILED');
  }
  return (payload as Envelope<UploadedAsset>).data;
}
