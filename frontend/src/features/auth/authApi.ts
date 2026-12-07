export type Role = 'client' | 'merchant' | 'admin';
export type User = { id: number; phone: string; name: string; role: Role; phone_verified: boolean };
export type Credentials = { phone: string; password: string; otp?: string };
export type Registration = Credentials & { name: string; role: 'client' | 'merchant' };

const base = '/api/v1/auth/';
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(base + path, { ...options, credentials: 'same-origin', cache: 'no-store' });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(data?.error || 'Service indisponible. Réessaie.', response.status);
  return data as T;
}

async function mutate<T>(path: string, body: object): Promise<T> {
  const { csrf } = await request<{ csrf: string }>('csrf/');
  return request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf }, body: JSON.stringify(body) });
}

export const authApi = {
  async me(admin = false): Promise<User | null> {
    try { return (await request<{ user: User }>(admin ? 'admin/me/' : 'me/')).user; }
    catch (error) { if (error instanceof ApiError && error.status === 401) return null; throw error; }
  },
  async login(data: Credentials, admin = false) { return (await mutate<{ user: User }>(admin ? 'admin/login/' : 'login/', data)).user; },
  async register(data: Registration) { return (await mutate<{ user: User }>('register/', data)).user; },
  async profile(name: string) { return (await mutate<{ user: User }>('profile/', { name })).user; },
  async password(oldPassword: string, newPassword: string) { return mutate<{ ok: boolean }>('password/', { old_password: oldPassword, new_password: newPassword }); },
  async logout() { return mutate<{ ok: boolean }>('logout/', {}); },
};
