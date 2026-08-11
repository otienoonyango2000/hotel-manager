/*
 * Base URL for the Express backend.
 */
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/*
 * This key must be identical to TOKEN_STORAGE_KEY in AuthContext.
 */
const TOKEN_STORAGE_KEY = "hotel_auth_token";

/*
 * Read the JWT saved by AuthContext after login or registration.
 */
function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

/*
 * Process JSON responses and convert unsuccessful responses
 * into readable JavaScript errors.
 */
async function handleApiResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || "Unable to process the booking request.",
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

/*
 * Create a new room booking.
 *
 * Protected endpoint:
 * POST /api/bookings
 */
export async function createBooking(bookingData) {
  const token = getAuthToken();

  if (!token) {
    const error = new Error(
      "You must log in before booking a room.",
    );

    error.status = 401;
    throw error;
  }

  const response = await fetch(`${API_BASE_URL}/bookings`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },

    body: JSON.stringify(bookingData),
  });

  return handleApiResponse(response);
}

/*
 * Get every booking belonging to the currently authenticated customer.
 *
 * Protected endpoint:
 * GET /api/bookings/my-bookings
 */
export async function getMyBookings() {
  const token = getAuthToken();

  /*
   * A protected request cannot be sent without the JWT.
   */
  if (!token) {
    const error = new Error(
      "You must log in before viewing your bookings.",
    );

    error.status = 401;
    throw error;
  }

  const response = await fetch(
    `${API_BASE_URL}/bookings/my-bookings`,
    {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return handleApiResponse(response);
}

/*
 * Cancel one booking belonging to the authenticated customer.
 *
 * Protected endpoint:
 * DELETE /api/bookings/:id
 */
export async function cancelBooking(bookingId) {
  const token = getAuthToken();

  if (!token) {
    const error = new Error(
      "You must log in before cancelling a booking.",
    );

    error.status = 401;
    throw error;
  }

  if (!bookingId) {
    throw new Error("Booking ID is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: "DELETE",

      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return handleApiResponse(response);
}

/*
 * Retrieve every booking in the hotel.
 *
 * Administrators may optionally filter bookings by status.
 *
 * Examples:
 * getAllBookings()
 * getAllBookings("PENDING")
 * getAllBookings("CONFIRMED")
 *
 * Protected admin endpoint:
 * GET /api/bookings
 * GET /api/bookings?status=PENDING
 */
export async function getAllBookings(status = "") {
  const token = getAuthToken();

  if (!token) {
    const error = new Error(
      "You must log in as an administrator to view bookings.",
    );

    error.status = 401;
    throw error;
  }

  const query = new URLSearchParams();

  if (status) {
    query.set("status", status);
  }

  const queryString = query.toString();

  const url = queryString
    ? `${API_BASE_URL}/bookings?${queryString}`
    : `${API_BASE_URL}/bookings`;

  const response = await fetch(url, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleApiResponse(response);
}

/*
 * Change a booking's workflow status.
 *
 * Examples:
 * PENDING → CONFIRMED
 * CONFIRMED → CHECKED_IN
 * CHECKED_IN → CHECKED_OUT
 *
 * Protected admin endpoint:
 * PATCH /api/bookings/:id/status
 */
export async function updateBookingStatus(
  bookingId,
  status,
) {
  const token = getAuthToken();

  if (!token) {
    const error = new Error(
      "Administrator authentication is required.",
    );

    error.status = 401;
    throw error;
  }

  if (!bookingId) {
    throw new Error("Booking ID is required.");
  }

  if (!status) {
    throw new Error("The new booking status is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/bookings/${encodeURIComponent(
      bookingId,
    )}/status`,
    {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },

      body: JSON.stringify({
        status,
      }),
    },
  );

  return handleApiResponse(response);
}

/*
 * Cancel any eligible booking as an administrator.
 *
 * The backend only permits PENDING or CONFIRMED bookings
 * to be cancelled.
 *
 * Protected endpoint:
 * DELETE /api/bookings/:id
 */
export async function cancelBookingAsAdmin(bookingId) {
  /*
   * The existing cancelBooking function already sends the correct
   * authenticated DELETE request. The backend determines whether
   * the logged-in account is a customer or administrator.
   */
  return cancelBooking(bookingId);
}