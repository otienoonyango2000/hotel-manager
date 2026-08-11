import { Navigate, Outlet, useLocation } from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

/*
 * ProtectedRoute prevents unauthenticated visitors from opening
 * customer or administrator pages.
 *
 * allowedRoles is optional. When provided, the logged-in user must
 * have one of the listed roles.
 *
 * Examples:
 *
 * <ProtectedRoute />
 *
 * <ProtectedRoute allowedRoles={["ADMIN"]} />
 */
function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();

  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  /*
   * Wait until AuthContext finishes validating any stored token.
   *
   * Without this loading state, the application could redirect a
   * valid user to login before /api/auth/me finishes.
   */
  if (loading) {
    return (
      <main className="authentication-loading">
        <p>Checking your account...</p>
      </main>
    );
  }

  /*
   * Redirect visitors who are not logged in.
   *
   * The original location is saved so LoginPage may return the user
   * to the page they originally requested.
   */
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  /*
   * Check role restrictions when allowedRoles is supplied.
   */
  if (
    allowedRoles &&
    !allowedRoles.includes(user?.role)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  /*
   * Outlet displays the nested protected route.
   */
  return <Outlet />;
}

export default ProtectedRoute;