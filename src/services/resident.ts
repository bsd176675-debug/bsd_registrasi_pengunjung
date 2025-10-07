import http from "@/lib/http";

export function ApiChangeImage(personId: string, payload: FormData) {
  return http.post(`master-resident/resident/${personId}/photo`, payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
}

export function ApiUpdateProfile<T>(personId: string, payload: T) {
  return http.put(
    `master-resident/update-resident-profile/${personId}`,
    payload
  );
}

export function ApiLogRegisterGuest<T>(params: T) {
  return http.get("master-resident/visitor", { params });
}
