import prisma from "../config/prisma.js";

/*
 * Booking statuses that prevent another customer from reserving
 * the same room during overlapping dates.
 *
 * CANCELLED and CHECKED_OUT bookings do not block new bookings.
 */
const BLOCKING_BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
];

/*
 * Convert Prisma Decimal values into normal JavaScript numbers.
 *
 * PostgreSQL Decimal values are returned by Prisma as Decimal
 * objects. React can work more easily with regular numbers.
 */
function formatBooking(booking) {
  return {
    ...booking,
    pricePerNight: Number(booking.pricePerNight),
    totalAmount: Number(booking.totalAmount),

    /*
     * When a room is included in the query, also convert its price.
     */
    room: booking.room
      ? {
          ...booking.room,
          pricePerNight: Number(booking.room.pricePerNight),
        }
      : undefined,
  };
}

/*
 * Calculate the number of hotel nights between two dates.
 *
 * Example:
 * Check-in: 2026-08-10
 * Check-out: 2026-08-15
 * Nights: 5
 */
function calculateNumberOfNights(checkInDate, checkOutDate) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24;

  const differenceInMilliseconds =
    checkOutDate.getTime() - checkInDate.getTime();

  return Math.ceil(
    differenceInMilliseconds / millisecondsPerDay,
  );
}

/*
 * Create a new room booking.
 *
 * The service contains the business rules and database operations.
 * The controller will only receive the HTTP request and send the
 * HTTP response.
 */
export async function createBookingService({
  userId,
  roomId,
  checkInDate,
  checkOutDate,
  numberOfGuests,
  specialRequest,
}) {
  /*
   * Confirm that the room exists.
   */
  const room = await prisma.room.findUnique({
    where: {
      id: roomId,
    },
  });

  if (!room) {
    const error = new Error("Room not found.");
    error.statusCode = 404;
    throw error;
  }

  /*
   * A deactivated room must not be booked.
   */
  if (!room.isActive) {
    const error = new Error(
      "This room is currently unavailable for booking.",
    );
    error.statusCode = 409;
    throw error;
  }

  /*
   * Rooms under maintenance or already marked as occupied
   * cannot accept a new reservation.
   */
  if (room.status !== "AVAILABLE") {
    const error = new Error(
      `This room cannot be booked because its status is ${room.status}.`,
    );
    error.statusCode = 409;
    throw error;
  }

  /*
   * Ensure the requested number of guests does not exceed
   * the room's maximum capacity.
   */
  if (numberOfGuests > room.capacity) {
    const error = new Error(
      `This room allows a maximum of ${room.capacity} guest(s).`,
    );
    error.statusCode = 400;
    throw error;
  }

  /*
   * Look for an existing booking whose dates overlap with
   * the requested dates.
   *
   * Two date ranges overlap when:
   *
   * existing check-in < requested check-out
   * AND
   * existing check-out > requested check-in
   *
   * A guest may therefore check in on the same day that a
   * previous guest checks out.
   */
  const overlappingBooking = await prisma.booking.findFirst({
    where: {
      roomId,

      status: {
        in: BLOCKING_BOOKING_STATUSES,
      },

      checkInDate: {
        lt: checkOutDate,
      },

      checkOutDate: {
        gt: checkInDate,
      },
    },
  });

  if (overlappingBooking) {
    const error = new Error(
      "This room is already booked for the selected dates.",
    );
    error.statusCode = 409;
    throw error;
  }

  /*
   * The customer does not provide numberOfNights, pricePerNight,
   * or totalAmount. The server calculates them to prevent a user
   * from changing the price through Postman or the React frontend.
   */
  const numberOfNights = calculateNumberOfNights(
    checkInDate,
    checkOutDate,
  );

  const pricePerNight = Number(room.pricePerNight);
  const totalAmount = pricePerNight * numberOfNights;

  /*
   * Save the booking and return related room and customer details.
   */
  const booking = await prisma.booking.create({
    data: {
      userId,
      roomId,
      checkInDate,
      checkOutDate,
      numberOfGuests,
      numberOfNights,
      pricePerNight,
      totalAmount,
      specialRequest: specialRequest || null,
      status: "PENDING",
    },

    include: {
      room: true,

      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  return formatBooking(booking);
}

/*
 * Return all bookings belonging to one authenticated customer.
 *
 * The newest bookings are returned first.
 */
export async function getMyBookingsService(userId) {
  const bookings = await prisma.booking.findMany({
    where: {
      userId,
    },

    include: {
      room: true,
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  return bookings.map(formatBooking);
}

/*
 * Return every booking in the hotel.
 *
 * This function is intended for administrators.
 * The optional status filter allows the admin to view bookings
 * such as PENDING, CONFIRMED, or CHECKED_IN.
 */
export async function getAllBookingsService({ status }) {
  const where = {};

  if (status) {
    where.status = status;
  }

  const bookings = await prisma.booking.findMany({
    where,

    include: {
      room: true,

      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  return bookings.map(formatBooking);
}

/*
 * These transitions define which booking-status changes are allowed.
 *
 * For example:
 * PENDING may become CONFIRMED or CANCELLED.
 * CONFIRMED may become CHECKED_IN or CANCELLED.
 *
 * Preventing random status changes protects the hotel's workflow.
 */
const ALLOWED_STATUS_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["CHECKED_OUT"],
  CHECKED_OUT: [],
  CANCELLED: [],
};

/*
 * Update a booking's status.
 *
 * This operation is restricted to administrators.
 */
export async function updateBookingStatusService({
  bookingId,
  newStatus,
}) {
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },

    include: {
      room: true,
    },
  });

  if (!booking) {
    const error = new Error("Booking not found.");
    error.statusCode = 404;
    throw error;
  }

  /*
   * Reject attempts to set the booking to its current status.
   */
  if (booking.status === newStatus) {
    const error = new Error(
      `This booking is already ${newStatus}.`,
    );
    error.statusCode = 400;
    throw error;
  }

  const allowedNextStatuses =
    ALLOWED_STATUS_TRANSITIONS[booking.status] ?? [];

  if (!allowedNextStatuses.includes(newStatus)) {
    const error = new Error(
      `Booking status cannot change from ${booking.status} to ${newStatus}.`,
    );
    error.statusCode = 409;
    throw error;
  }

  /*
   * Prisma transaction ensures that both the booking and room
   * updates succeed together.
   *
   * If one operation fails, neither change is saved.
   */
  const updatedBooking = await prisma.$transaction(
    async (transaction) => {
      const bookingUpdate = await transaction.booking.update({
        where: {
          id: bookingId,
        },

        data: {
          status: newStatus,
        },

        include: {
          room: true,

          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      /*
       * A room becomes OCCUPIED when the guest checks in.
       */
      if (newStatus === "CHECKED_IN") {
        await transaction.room.update({
          where: {
            id: booking.roomId,
          },

          data: {
            status: "OCCUPIED",
          },
        });
      }

      /*
       * A room becomes AVAILABLE after check-out or cancellation.
       */
      if (
        newStatus === "CHECKED_OUT" ||
        newStatus === "CANCELLED"
      ) {
        await transaction.room.update({
          where: {
            id: booking.roomId,
          },

          data: {
            status: "AVAILABLE",
          },
        });
      }

      return bookingUpdate;
    },
  );

  /*
   * Update the included room object so that the response contains
   * its latest operational status.
   */
  const latestBooking = await prisma.booking.findUnique({
    where: {
      id: updatedBooking.id,
    },

    include: {
      room: true,

      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  return formatBooking(latestBooking);
}

/*
 * Cancel a customer's own booking.
 *
 * Customers may cancel only PENDING or CONFIRMED bookings.
 * They cannot cancel after checking in or checking out.
 */
export async function cancelBookingService({
  bookingId,
  userId,
  isAdmin = false,
}) {
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },

    include: {
      room: true,
    },
  });

  if (!booking) {
    const error = new Error("Booking not found.");
    error.statusCode = 404;
    throw error;
  }

  /*
   * A normal customer may only cancel their own booking.
   * Administrators are allowed to cancel any booking.
   */
  if (!isAdmin && booking.userId !== userId) {
    const error = new Error(
      "You do not have permission to cancel this booking.",
    );
    error.statusCode = 403;
    throw error;
  }

  if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
    const error = new Error(
      `A ${booking.status} booking cannot be cancelled.`,
    );
    error.statusCode = 409;
    throw error;
  }

  const cancelledBooking = await prisma.booking.update({
    where: {
      id: bookingId,
    },

    data: {
      status: "CANCELLED",
    },

    include: {
      room: true,

      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  return formatBooking(cancelledBooking);
}