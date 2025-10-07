import Cookies from "js-cookie";

export const AUTH_COOKIE_KEY = "auth_data";

export function clearAuthCookie() {
  Cookies.remove(AUTH_COOKIE_KEY, { path: "/" });
}

export function readAuthToken(): string | null {
  try {
    const raw = Cookies.get(AUTH_COOKIE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj?.token ?? obj?.access_token ?? null;
  } catch {
    return null;
  }
}
