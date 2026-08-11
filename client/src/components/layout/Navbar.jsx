import { useLocation, useNavigate } from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./Navbar.css";

/*
 * Navbar displays:
 * - Hamburger navigation button
 * - Current page title
 * - Authenticated user information
 * - Logout button
 */
function Navbar({
  sidebarOpen,
  onMenuClick,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useAuth();

  /*
   * Convert the current URL into a readable page title.
   */
  function getPageTitle() {
    if (location.pathname === "/admin") {
      return "Admin Dashboard";
    }

    if (location.pathname === "/admin/bookings") {
      return "Booking Management";
    }

    if (location.pathname === "/admin/rooms") {
      return "Room Management";
    }

    if (location.pathname === "/admin/customers") {
      return "Customer Management";
    }

    if (location.pathname === "/admin/inventory") {
      return "Inventory Management";
    }

    if (location.pathname === "/admin/billing") {
      return "Billing Management";
    }

    if (location.pathname === "/dashboard") {
      return "Dashboard";
    }

    if (location.pathname === "/rooms") {
      return "Hotel Rooms";
    }

    if (location.pathname.startsWith("/rooms/")) {
      return "Room Details";
    }

    if (location.pathname === "/my-bookings") {
      return "My Bookings";
    }

    if (location.pathname === "/profile") {
      return "My Profile";
    }

    return "Hotel Manager";
  }

  /*
   * Create initials for the circular user avatar.
   */
  function getUserInitials() {
    const firstInitial =
      user?.firstName?.charAt(0)?.toUpperCase() || "";

    const lastInitial =
      user?.lastName?.charAt(0)?.toUpperCase() || "";

    return firstInitial + lastInitial || "U";
  }

  /*
   * Clear authentication and return to login.
   */
  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="dashboard-navbar">
      <div className="navbar-left-section">
        <button
          className="navbar-menu-button"
          type="button"
          aria-label={
            sidebarOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={sidebarOpen}
          onClick={onMenuClick}
        >
          {/*
           * Three lines create the hamburger icon.
           */}
          <span />
          <span />
          <span />
        </button>

        <div className="navbar-page-information">
          <p>Welcome back</p>
          <h1>{getPageTitle()}</h1>
        </div>
      </div>

      <div className="navbar-actions">
        <button
          className="notification-button"
          type="button"
          aria-label="Notifications"
        >
          <span>♢</span>
          <span className="notification-indicator" />
        </button>

        <div className="navbar-user">
          <div className="navbar-user-avatar">
            {getUserInitials()}
          </div>

          <div className="navbar-user-details">
            <strong>
              {user?.firstName} {user?.lastName}
            </strong>

            <span>
              {user?.role?.replaceAll("_", " ")}
            </span>
          </div>
        </div>

        <button
          className="navbar-logout-button"
          type="button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;