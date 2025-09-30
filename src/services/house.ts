import axios from "axios";

const webService = import.meta.env.VITE_API_BASE_URL;
const secretKey = import.meta.env.VITE_SECRET_KEY;

export function ApiGetHouse<T>(params: T) {
  const url = webService + "public/master/housing";
  const res = axios({
    method: "GET",
    params: params,
    url: url,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": secretKey,
    },
  });
  return res;
}

export function apiGetHouseCode<T extends Record<string, unknown>>(
  params: T,
  opts?: { signal?: AbortSignal }
) {
  const url = `${webService}public/master/house-code`;
  return axios({
    method: "GET",
    params,
    url: url,
    signal: opts?.signal,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": secretKey,
    },
    paramsSerializer: {
      serialize: (p: Record<string, unknown>) =>
        Object.entries(p)
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(
            ([k, v]) =>
              `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
          )
          .join("&"),
    },
  });
}
