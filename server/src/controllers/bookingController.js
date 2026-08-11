import {
  createBookingService,
} from "../services/bookingService.js";
import {
  cancelBookingService,
  getAllBookingsService,
  getMyBookingsService,
  updateBookingStatusService,
} from "../services/bookingService.js";

/*
 * Remove the time section from a date so that date comparisons
 * are based on calendar days rather than the current time.
 */
function getStartOfToday() {
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  return today;
}

/*
 * Create a room booking for the currently authenticated customer.
 *
 * Protected route:
 * POST /api/bookings
 */
export async function createBooking(req, res, next) {
  try {
    /*
     * Prevent a server crash if no JSON body was provided.
     */
    const {
      roomId,
      checkInDate,
      checkOutDate,
      numberOfGuests,
      specialRequest,
    } = req.body ?? {};

    /*
     * Validate required booking fields.
     */
    if (
      !roomId ||
      !checkInDate ||
      !checkOutDate ||
      numberOfGuests === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Room, check-in date, check-out date and number of guests are required.",
      });
    }

    /*
     * Convert the date strings from JSON into JavaScript Date objects.
     */
    const parsedCheckInDate = new Date(checkInDate);
    const parsedCheckOutDate = new Date(checkOutDate);

    /*
     * An invalid date produces NaN when getTime() is called.
     */
    if (
      Number.isNaN(parsedCheckInDate.getTime()) ||
      Number.isNaN(parsedCheckOutDate.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Check-in date and check-out date must be valid dates.",
      });
    }

    /*
     * Normalize hotel dates to midnight.
     *
     * This prevents the current clock time from making today's
     * check-in appear to be in the past.
     */
    parsedCheckInDate.setHours(0, 0, 0, 0);
    parsedCheckOutDate.setHours(0, 0, 0, 0);

    const today = getStartOfToday();

    if (parsedCheckInDate < today) {
      return res.status(400).json({
        success: false,
        message: "Check-in date cannot be in the past.",
      });
    }

    if (parsedCheckOutDate <= parsedCheckInDate) {
      return res.status(400).json({
        success: false,
        message:
          "Check-out date must be later than the check-in date.",
      });
    }

    /*
     * Convert the guest count into a number because form inputs
     * from React may arrive as strings.
     */
    const parsedNumberOfGuests = Number(numberOfGuests);

    if (
      !Number.isInteger(parsedNumberOfGuests) ||
      parsedNumberOfGuests < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Number of guests must be a positive whole number.",
      });
    }

    if (
      specialRequest !== undefined &&
      specialRequest !== null &&
      typeof specialRequest !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Special request must be text.",
      });
    }

    /*
     * protectRoute should attach the authenticated user to req.user.
     *
     * The fallback to userId supports either common middleware shape:
     * req.user.id or req.user.userId.
     */
    const authenticatedUserId =
      req.user?.id ?? req.user?.userId;

    if (!authenticatedUserId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user information is missing.",
      });
    }

    const booking = await createBookingService({
      userId: authenticatedUserId,
      roomId: roomId.trim(),
      checkInDate: parsedCheckInDate,
      checkOutDate: parsedCheckOutDate,
      numberOfGuests: parsedNumberOfGuests,
      specialRequest: specialRequest?.trim() || null,
    });

    return res.status(201).json({
      success: true,
      message:
        "Booking created successfully and is awaiting confirmation.",
      booking,
    });
  } catch (error) {
    /*
     * Pass service and database errors to the application's
     * central error-handling middleware.
     */
    next(error);
  }
}

/*
 * Booking statuses currently supported by the database.
 */
const VALID_BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
];

/*
 * Retrieve the authenticated customer's booking history.
 *
 * Protected route:
 * GET /api/bookings/my-bookings
 */
export async function getMyBookings(req, res, next) {
  try {
    const authenticatedUserId =
      req.user?.id ?? req.user?.userId;

    if (!authenticatedUserId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user information is missing.",
      });
    }

    const bookings = await getMyBookingsService(
      authenticatedUserId,
    );

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Retrieve every hotel booking.
 *
 * Admin route:
 * GET /api/bookings
 *
 * Optional filter:
 * GET /api/bookings?status=PENDING
 */
export async function getAllBookings(req, res, next) {
  try {
    const { status } = req.query;

    let normalizedStatus;

    if (status) {
      normalizedStatus = status.trim().toUpperCase();

      if (
        !VALID_BOOKING_STATUSES.includes(normalizedStatus)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status filter.",
        });
      }
    }

    const bookings = await getAllBookingsService({
      status: normalizedStatus,
    });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Change the status of a booking.
 *
 * Admin route:
 * PATCH /api/bookings/:id/status
 */
export async function updateBookingStatus(
  req,
  res,
  next,
) {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};

    if (!status || typeof status !== "string") {
      return res.status(400).json({
        success: false,
        message: "Booking status is required.",
      });
    }

    const normalizedStatus = status.trim().toUpperCase();

    if (
      !VALID_BOOKING_STATUSES.includes(normalizedStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    /*
     * New bookings are created as PENDING.
     * Therefore, an administrator should not manually change
     * an existing booking back to PENDING.
     */
    if (normalizedStatus === "PENDING") {
      return res.status(400).json({
        success: false,
        message:
          "An existing booking cannot be changed back to PENDING.",
      });
    }

    const booking = await updateBookingStatusService({
      bookingId: id,
      newStatus: normalizedStatus,
    });

    return res.status(200).json({
      success: true,
      message: `Booking status changed to ${normalizedStatus}.`,
      booking,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Cancel a booking.
 *
 * Customers can cancel their own PENDING or CONFIRMED bookings.
 * Administrators can cancel any eligible booking.
 *
 * Protected route:
 * DELETE /api/bookings/:id
 */
export async function cancelBooking(req, res, next) {
  try {
    const { id } = req.params;

    const authenticatedUserId =
      req.user?.id ?? req.user?.userId;

    if (!authenticatedUserId) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user information is missing.",
      });
    }

    const booking = await cancelBookingService({
      bookingId: id,
      userId: authenticatedUserId,
      isAdmin: req.user?.role === "ADMIN",
    });

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
      booking,
    });
  } catch (error) {
    next(error);
  }
}