import { useState } from "react";
import { Outlet } from "react-router";

import Navbar from "./Navbar.jsx";
import Sidebar from "./Sidebar.jsx";

import "./DashboardLayout.css";

/*
 * DashboardLayout creates the shared structure used by all
 * authenticated customer and administrator pages.
 *
 * sidebarOpen controls whether the navigation sidebar is visible.
 */
function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  /*
   * Open or close the sidebar when the hamburger button is clicked.
   */
  function toggleSidebar() {
    setSidebarOpen((currentValue) => !currentValue);
  }

  /*
   * Close the sidebar.
   *
   * This function is used by the close button, overlay,
   * and navigation links.
   */
  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="dashboard-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      {/*
       * The overlay darkens the page when the sidebar is open.
       * Clicking it closes the sidebar.
       */}
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          type="button"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
        />
      )}

      <div className="dashboard-main">
        <Navbar
          sidebarOpen={sidebarOpen}
          onMenuClick={toggleSidebar}
        />

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;