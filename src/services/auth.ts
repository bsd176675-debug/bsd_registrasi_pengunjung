import http from "@/lib/http";
import axios from "axios";

const webService = import.meta.env.VITE_API_BASE_URL;
const secretKey = import.meta.env.VITE_SECRET_KEY;

export function ApiLogin<T>(payload: T) {
  const url = webService + "auth/v2/login-petugas";
  const res = axios({
    method: "POST",
    data: payload,
    url: url,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": secretKey,
    },
  });
  return res;
}

export function ApiRegister<T>(payload: T) {
  const url = webService + "public/master/security-register";
  const res = axios({
    method: "POST",
    data: payload,
    url: url,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": secretKey,
    },
  });
  return res;
}

export function ApiForgotPassword<T>(payload: T) {
  const url = webService + "public/auth/forgot-password-security";
  const res = axios({
    method: "POST",
    data: payload,
    url: url,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": secretKey,
    },
  });
  return res;
}

export function ApiGetMe() {
  return http.get("auth/get-profile");
}

export function ApiChangePassword<T>(payload: T) {
  return http.post("auth/change-password-security", payload);
}
