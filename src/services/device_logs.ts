import http from "@/lib/http";

export function ApiLogRegisterGuest<T>(params: T) {
  return http.get("public/log/resident-device-status", { params });
}
