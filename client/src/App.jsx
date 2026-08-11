import { Navigate, Route, Routes } from "react-router";

import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";

import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";

import CustomerDashboard from "./pages/dashboard/CustomerDashboard.jsx";
import RoomsPage from "./pages/dashboard/RoomsPage.jsx";
import RoomDetailsPage from "./pages/dashboard/RoomDetailsPage.jsx";
import ProfilePage from "./pages/dashboard/ProfilePage.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import MyBookingsPage from "./pages/dashboard/MyBookingsPage.jsx";
import ManageBookingsPage from "./pages/admin/ManageBookingsPage.jsx";
import ManageRoomsPage from "./pages/admin/ManageRoomsPage.jsx";

/*
 * App defines all public, customer and administrator routes.
 *
 * Public routes:
 * - /login
 * - /register
 *
 * Protected customer routes:
 * - /dashboard
 * - /rooms
 * - /rooms/:roomId
 * - /profile
 *
 * Protected administrator routes:
 * - /admin
 */
function App() {
  return (
    <Routes>
      {/*
       * The root route sends visitors to the login page.
       *
       * Authenticated users may later be redirected by LoginPage
       * according to their account role.
       */}
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      {/*
       * Public authentication pages.
       */}
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/register"
        element={<RegisterPage />}
      />

      {/*
       * All routes nested inside ProtectedRoute require a valid
       * authenticated account.
       */}
      <Route element={<ProtectedRoute />}>
        {/*
         * DashboardLayout normally contains the Navbar, Sidebar and
         * an Outlet where each dashboard page will be displayed.
         */}
        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={<CustomerDashboard />}
          />

          <Route
            path="/rooms"
            element={<RoomsPage />}
          />

          <Route
            path="/rooms/:roomId"
            element={<RoomDetailsPage />}
          />

          <Route
            path="/my-bookings"
            element={<MyBookingsPage />}
          />

          <Route
            path="/profile"
            element={<ProfilePage />}
          />
        </Route>
      </Route>

      {/*
       * Administrator-only routes.
       */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]} />
        }
      >
          {/*
      * Admin pages also use the shared dashboard layout.
      * Sidebar and Navbar will change their links based on the ADMIN role.
      */}
      <Route element={<DashboardLayout />}>
      
        <Route
          path="/admin"
          element={<AdminDashboard />}
        />
      

      <Route
        path="/admin/bookings"
        element={<ManageBookingsPage />}
      />

      <Route
        path="/admin/rooms"
        element={<ManageRoomsPage />}
      />

      {/*
       * Unknown addresses return the user to the application root.
       */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
      </Route>
      </Route>
    </Routes>
  );
}

export default App;