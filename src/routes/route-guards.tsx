import { getAuth } from "@/lib/auth";
import { Navigate, Outlet } from "react-router-dom";

export function RequireAuth() {
  const auth = getAuth();
  return auth ? <Outlet /> : <Navigate to="/" replace />;
}

export function PublicOnly() {
  const auth = getAuth();
  return auth ? <Navigate to="/visitor-portal" replace /> : <Outlet />;
}
