import { NavLink } from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./Sidebar.css";

/*
 * Sidebar displays navigation links according to the
 * authenticated user's role.
 *
 * isOpen controls whether the sidebar is visible.
 * onClose hides it after selecting a link or pressing close.
 */
function Sidebar({
  isOpen,
  onClose,
}) {
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";

  function getNavigationClass({ isActive }) {
    return isActive
      ? "sidebar-link sidebar-link-active"
      : "sidebar-link";
  }

  return (
    <aside
      className={`dashboard-sidebar ${
        isOpen ? "dashboard-sidebar-open" : ""
      }`}
      aria-hidden={!isOpen}
    >
      <div className="sidebar-top-section">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            HM
          </div>

          <div>
            <h2>Hotel Manager</h2>

            <p>
              {isAdmin
                ? "Administrator Portal"
                : "Customer Portal"}
            </p>
          </div>
        </div>

        <button
          className="sidebar-close-button"
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <nav className="sidebar-navigation">
        <p className="sidebar-section-label">
          Main menu
        </p>

        {isAdmin ? (
          <>
            <NavLink
              className={getNavigationClass}
              to="/admin"
              end
              onClick={onClose}
            >
              <span className="sidebar-link-icon">⌂</span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/admin/bookings"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">▤</span>
              <span>Bookings</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/admin/rooms"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">▣</span>
              <span>Rooms</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/admin/customers"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">◉</span>
              <span>Customers</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/admin/inventory"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">□</span>
              <span>Inventory</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/admin/billing"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">₭</span>
              <span>Billing</span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink
              className={getNavigationClass}
              to="/dashboard"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">⌂</span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/rooms"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">▣</span>
              <span>Rooms</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/my-bookings"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">▤</span>
              <span>My Bookings</span>
            </NavLink>

            <NavLink
              className={getNavigationClass}
              to="/profile"
              onClick={onClose}
            >
              <span className="sidebar-link-icon">◉</span>
              <span>Profile</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <p>Hotel Management System</p>
        <span>Version 1.0</span>
      </div>
    </aside>
  );
}

export default Sidebar;