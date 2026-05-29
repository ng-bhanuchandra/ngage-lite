import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "src/providers/AuthTokenProvider";

export const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login but save the attempted URL
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
