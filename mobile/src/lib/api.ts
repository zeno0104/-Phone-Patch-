import Constants from "expo-constants";

/**
 * 노조 본부(Spring Boot 백엔드) 창구.
 * 주소는 app.json의 extra.apiUrl. 폰을 USB로 연결했다면 `adb reverse tcp:8080 tcp:8080`으로
 * 폰의 localhost:8080이 PC의 서버로 이어진다.
 */
const BASE = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ?? "http://localhost:8080";
const TIMEOUT_MS = 6000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export type User = { id: number; email: string; bossName: string };
export type AuthResult = { token: string; user: User };

async function call<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: ctrl.signal,
    });
  } catch {
    throw new ApiError("노조 본부(서버)에 연결할 수 없어요. PC에서 서버가 켜져 있는지 확인해 주세요.", 0);
  } finally {
    clearTimeout(timer);
  }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (body as { message?: string } | null)?.message;
    throw new ApiError(msg ?? "요청을 처리하지 못했어요. 잠시 뒤 다시 해 주세요.", res.status);
  }
  return body as T;
}

export function signup(email: string, password: string, bossName: string): Promise<AuthResult> {
  return call("/api/auth/signup", { method: "POST", body: JSON.stringify({ email, password, bossName }) });
}

export function login(email: string, password: string): Promise<AuthResult> {
  return call("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export function logoutRemote(token: string): Promise<unknown> {
  return call("/api/auth/logout", { method: "POST" }, token);
}

export function me(token: string): Promise<User> {
  return call("/api/me", {}, token);
}

export function updateBossName(token: string, bossName: string): Promise<User> {
  return call("/api/me", { method: "PUT", body: JSON.stringify({ bossName }) }, token);
}
