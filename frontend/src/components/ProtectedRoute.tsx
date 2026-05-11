import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext";

type ProtectedRouteProps = {
  requiredRole?: "Admin" | "Customer";
  requiredPermission?: string;
};

export default function ProtectedRoute({ requiredRole, requiredPermission }: ProtectedRouteProps) {
  const { isAuthenticated, isReady, user } = useAuth();

  if (!isReady) {
    return <div className="route-loader">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to={user?.role === "Admin" ? "/admin" : "/"} replace />;
  }

  if (requiredPermission && !user?.permissions.includes(requiredPermission)) {
    return <Navigate to={user?.role === "Admin" ? "/admin" : "/"} replace />;
  }

  return <Outlet />;
}
