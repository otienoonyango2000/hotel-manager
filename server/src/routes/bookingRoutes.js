import express from "express";

import {
  cancelBooking,
  createBooking,
  getAllBookings,
  getMyBookings,
  updateBookingStatus,
} from "../controllers/bookingController.js";

import {
  allowRoles,
  protectRoute,
} from "../middleware/authMiddleware.js";

const router = express.Router();

/*
 * Create a room booking.
 *
 * Customers and administrators can use this route.
 */
router.post(
  "/",
  protectRoute,
  allowRoles("CUSTOMER", "ADMIN"),
  createBooking,
);

/*
 * Return the authenticated customer's own bookings.
 *
 * This route must appear before routes that use /:id because
 * Express reads routes from top to bottom.
 */
router.get(
  "/my-bookings",
  protectRoute,
  allowRoles("CUSTOMER", "ADMIN"),
  getMyBookings,
);

/*
 * Return every booking.
 *
 * Only administrators should see all customers' bookings.
 */
router.get(
  "/",
  protectRoute,
  allowRoles("ADMIN"),
  getAllBookings,
);

/*
 * Allow administrators to move a booking through its workflow:
 *
 * PENDING → CONFIRMED → CHECKED_IN → CHECKED_OUT
 */
router.patch(
  "/:id/status",
  protectRoute,
  allowRoles("ADMIN"),
  updateBookingStatus,
);

/*
 * Allow customers to cancel their own eligible bookings.
 * Administrators may also use this endpoint.
 */
router.delete(
  "/:id",
  protectRoute,
  allowRoles("CUSTOMER", "ADMIN"),
  cancelBooking,
);

export default router;