export const API_URL = '/api';

let token: string | null = null;
let actingGymId: number | null = null;
let onUnauthorized: (() => void) | null = null;

export const apiAuth = {
  setToken: (t: string | null) => (token = t),
  setActingGym: (id: number | null) => (actingGymId = id),
  onUnauthorized: (fn: () => void) => (onUnauthorized = fn),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (actingGymId) headers['x-gym-id'] = String(actingGymId);

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach Uplift. Check your internet connection.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    const msg = Array.isArray(data.message) ? data.message.map((m: string) => m.replace(/^\w+: /, '')).join('\n') : data.message;
    throw new ApiError(res.status, msg || 'Something went wrong');
  }
  return data as T;
}
