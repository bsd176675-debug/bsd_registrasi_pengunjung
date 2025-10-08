import axios from "axios";
import Cookies from "js-cookie";
import { AxiosRequestHeaders } from "axios";
import { clearAuthCookie } from "@/utils/auth-cookie";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL as string,
  headers: {
    "Content-Type": "application/json",
    "x-api-key": import.meta.env.VITE_SECRET_KEY as string,
  },
});

function getAuthToken(): string | null {
  try {
    const raw = Cookies.get("auth_data");
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj?.token ?? null;
  } catch {
    return null;
  }
}

http.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    if (config.headers) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
  } else if (config.headers?.Authorization) {
    delete (config.headers as AxiosRequestHeaders).Authorization;
  }

  // Auto-detect FormData and set proper Content-Type
  if (config.data instanceof FormData) {
    config.headers["Content-Type"] = "multipart/form-data";
  }

  return config;
});

http.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err?.config?.url?.includes("auth/change-password-security")) {
      return Promise.reject(err);
    }
    if (err?.response?.status === 401) {
      clearAuthCookie();
      window.location.assign("/");
    }
    return Promise.reject(err);
  }
);

export default http;
