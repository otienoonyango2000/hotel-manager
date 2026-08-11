import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router";

import {
  cancelBookingAsAdmin,
  getAllBookings,
  updateBookingStatus,
} from "../../services/bookingService.js";

import "./ManageBookingsPage.css";

/*
 * Booking statuses supported by the backend.
 */
const BOOKING_FILTERS = [
  {
    value: "",
    label: "All bookings",
  },
  {
    value: "PENDING",
    label: "Pending",
  },
  {
    value: "CONFIRMED",
    label: "Confirmed",
  },
  {
    value: "CHECKED_IN",
    label: "Checked in",
  },
  {
    value: "CHECKED_OUT",
    label: "Checked out",
  },
  {
    value: "CANCELLED",
    label: "Cancelled",
  },
];

/*
 * Define the next normal status in the booking workflow.
 *
 * This controls which main action button is shown for each booking.
 */
const NEXT_BOOKING_ACTION = {
  PENDING: {
    status: "CONFIRMED",
    label: "Confirm booking",
  },

  CONFIRMED: {
    status: "CHECKED_IN",
    label: "Check guest in",
  },

  CHECKED_IN: {
    status: "CHECKED_OUT",
    label: "Check guest out",
  },
};

/*
 * Only pending and confirmed bookings can be cancelled.
 */
const CANCELLABLE_STATUSES = [
  "PENDING",
  "CONFIRMED",
];

/*
 * ManageBookingsPage allows administrators to view and process
 * every customer booking in the hotel.
 */
function ManageBookingsPage() {
  const navigate = useNavigate();

  /*
   * Store all bookings returned by the backend.
   */
  const [bookings, setBookings] = useState([]);

  /*
   * Store the currently selected booking-status filter.
   */
  const [statusFilter, setStatusFilter] = useState("");

  /*
   * Controls the loading state while bookings are being fetched.
   */
  const [loading, setLoading] = useState(true);

  /*
   * Stores an API or validation error.
   */
  const [error, setError] = useState("");

  /*
   * Stores a successful update message.
   */
  const [successMessage, setSuccessMessage] =
    useState("");

  /*
   * Stores the booking currently being updated.
   *
   * This prevents repeated clicks while an API request is running.
   */
  const [processingBookingId, setProcessingBookingId] =
    useState(null);

  /*
   * Retrieve bookings from the backend using the selected filter.
   */
  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllBookings(statusFilter);

      const bookingList = Array.isArray(response)
        ? response
        : response.bookings || [];

      setBookings(bookingList);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load hotel bookings.",
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  /*
   * Reload the list whenever the administrator changes the filter.
   */
  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  /*
   * Calculate dashboard booking totals from the currently loaded data.
   */
  const bookingStatistics = useMemo(() => {
    return {
      total: bookings.length,

      pending: bookings.filter(
        (booking) => booking.status === "PENDING",
      ).length,

      confirmed: bookings.filter(
        (booking) => booking.status === "CONFIRMED",
      ).length,

      checkedIn: bookings.filter(
        (booking) => booking.status === "CHECKED_IN",
      ).length,
    };
  }, [bookings]);

  /*
   * Convert a database date into readable text.
   */
  function formatDate(dateValue) {
    if (!dateValue) {
      return "Not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return new Intl.DateTimeFormat("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }

  /*
   * Display prices using Kenyan shillings.
   */
  function formatPrice(amount) {
    const numericAmount = Number(amount);

    if (Number.isNaN(numericAmount)) {
      return amount;
    }

    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      maximumFractionDigits: 0,
    }).format(numericAmount);
  }

  /*
   * Convert statuses such as CHECKED_IN into CHECKED IN.
   */
  function formatStatus(status) {
    return status?.replaceAll("_", " ") || "UNKNOWN";
  }

  /*
   * Replace one booking inside the existing state after the
   * backend returns its updated version.
   */
  function replaceBooking(updatedBooking) {
    setBookings((currentBookings) =>
      currentBookings.map((booking) =>
        booking.id === updatedBooking.id
          ? updatedBooking
          : booking,
      ),
    );
  }

  /*
   * Move a booking to the next valid workflow status.
   */
  async function handleStatusUpdate(
    booking,
    nextStatus,
  ) {
    const actionText =
      NEXT_BOOKING_ACTION[booking.status]?.label ||
      "Update booking";

    const confirmed = window.confirm(
      `${actionText} for Room ${
        booking.room?.roomNumber || ""
      }?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setProcessingBookingId(booking.id);

      const response = await updateBookingStatus(
        booking.id,
        nextStatus,
      );

      const updatedBooking =
        response.booking ?? response;

      replaceBooking(updatedBooking);

      setSuccessMessage(
        `Booking status changed to ${formatStatus(
          updatedBooking.status,
        )}.`,
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to update the booking status.",
      );
    } finally {
      setProcessingBookingId(null);
    }
  }

  /*
   * Cancel a pending or confirmed booking.
   */
  async function handleCancellation(booking) {
    const confirmed = window.confirm(
      `Cancel the booking belonging to ${
        booking.user?.firstName || "this customer"
      } for Room ${booking.room?.roomNumber || ""}?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setProcessingBookingId(booking.id);

      const response = await cancelBookingAsAdmin(
        booking.id,
      );

      const updatedBooking =
        response.booking ?? response;

      replaceBooking(updatedBooking);

      setSuccessMessage(
        "Booking cancelled successfully.",
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to cancel the booking.",
      );
    } finally {
      setProcessingBookingId(null);
    }
  }

  return (
    <main className="admin-bookings-page">
      <header className="admin-bookings-header">
        <div>
          <p className="admin-bookings-eyebrow">
            Reservation management
          </p>

          <h1>Hotel Bookings</h1>

          <p>
            Review customer reservations and manage the complete
            check-in and check-out workflow.
          </p>
        </div>

        <div className="admin-booking-header-actions">
          <button
            className="admin-back-button"
            type="button"
            onClick={() => navigate("/admin")}
          >
            Back to dashboard
          </button>

          <button
            className="admin-refresh-button"
            type="button"
            onClick={loadBookings}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh bookings"}
          </button>
        </div>
      </header>

      {error && (
        <div
          className="admin-bookings-alert admin-bookings-error"
          role="alert"
        >
          <div>
            <strong>Unable to complete the request</strong>
            <span>{error}</span>
          </div>

          <button type="button" onClick={loadBookings}>
            Retry
          </button>
        </div>
      )}

      {successMessage && (
        <div
          className="admin-bookings-alert admin-bookings-success"
          role="status"
        >
          <div>
            <strong>Booking updated</strong>
            <span>{successMessage}</span>
          </div>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
          >
            Close
          </button>
        </div>
      )}

      <section className="admin-booking-statistics">
        <article>
          <span>Total displayed</span>
          <strong>{bookingStatistics.total}</strong>
        </article>

        <article>
          <span>Pending</span>
          <strong>{bookingStatistics.pending}</strong>
        </article>

        <article>
          <span>Confirmed</span>
          <strong>{bookingStatistics.confirmed}</strong>
        </article>

        <article>
          <span>Currently checked in</span>
          <strong>{bookingStatistics.checkedIn}</strong>
        </article>
      </section>

      <section className="admin-bookings-toolbar">
        <div>
          <h2>Reservation records</h2>

          <p>
            {loading
              ? "Loading bookings..."
              : `${bookings.length} booking${
                  bookings.length === 1 ? "" : "s"
                } found`}
          </p>
        </div>

        <label>
          Filter by status

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            {BOOKING_FILTERS.map((filter) => (
              <option
                key={filter.value || "ALL"}
                value={filter.value}
              >
                {filter.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {loading && (
        <section className="admin-bookings-state">
          <div className="admin-bookings-spinner" />

          <h2>Loading hotel bookings</h2>

          <p>
            Please wait while the reservation records are retrieved.
          </p>
        </section>
      )}

      {!loading && !error && bookings.length === 0 && (
        <section className="admin-bookings-state">
          <div className="admin-empty-bookings-icon">
            B
          </div>

          <h2>No bookings found</h2>

          <p>
            No reservation records match the selected status filter.
          </p>
        </section>
      )}

      {!loading && bookings.length > 0 && (
        <section className="admin-bookings-table-card">
          <div className="admin-bookings-table-wrapper">
            <table className="admin-bookings-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Room</th>
                  <th>Stay dates</th>
                  <th>Guests</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => {
                  const customer = booking.user || {};
                  const room = booking.room || {};

                  const nextAction =
                    NEXT_BOOKING_ACTION[booking.status];

                  const isProcessing =
                    processingBookingId === booking.id;

                  return (
                    <tr key={booking.id}>
                      <td>
                        <div className="admin-customer-cell">
                          <div className="admin-customer-avatar">
                            {customer.firstName
                              ?.charAt(0)
                              ?.toUpperCase() || "C"}

                            {customer.lastName
                              ?.charAt(0)
                              ?.toUpperCase() || ""}
                          </div>

                          <div>
                            <strong>
                              {customer.firstName || "Unknown"}{" "}
                              {customer.lastName || "Customer"}
                            </strong>

                            <span>
                              {customer.email ||
                                "No email available"}
                            </span>

                            {customer.phone && (
                              <small>{customer.phone}</small>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="admin-room-cell">
                          <strong>
                            Room {room.roomNumber || "—"}
                          </strong>

                          <span>
                            {room.name || "Hotel room"}
                          </span>

                          <small>
                            {room.category || "STANDARD"}
                          </small>
                        </div>
                      </td>

                      <td>
                        <div className="admin-stay-dates">
                          <span>
                            <small>In</small>
                            {formatDate(
                              booking.checkInDate,
                            )}
                          </span>

                          <span>
                            <small>Out</small>
                            {formatDate(
                              booking.checkOutDate,
                            )}
                          </span>

                          <strong>
                            {booking.numberOfNights} night
                            {Number(
                              booking.numberOfNights,
                            ) === 1
                              ? ""
                              : "s"}
                          </strong>
                        </div>
                      </td>

                      <td>
                        {booking.numberOfGuests} guest
                        {Number(
                          booking.numberOfGuests,
                        ) === 1
                          ? ""
                          : "s"}
                      </td>

                      <td>
                        <div className="admin-total-cell">
                          <strong>
                            {formatPrice(
                              booking.totalAmount,
                            )}
                          </strong>

                          <span>
                            {formatPrice(
                              booking.pricePerNight,
                            )}{" "}
                            / night
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`admin-booking-status admin-booking-status-${booking.status?.toLowerCase()}`}
                        >
                          {formatStatus(booking.status)}
                        </span>
                      </td>

                      <td>
                        <div className="admin-booking-actions">
                          {nextAction && (
                            <button
                              className="admin-primary-action"
                              type="button"
                              disabled={isProcessing}
                              onClick={() =>
                                handleStatusUpdate(
                                  booking,
                                  nextAction.status,
                                )
                              }
                            >
                              {isProcessing
                                ? "Processing..."
                                : nextAction.label}
                            </button>
                          )}

                          {CANCELLABLE_STATUSES.includes(
                            booking.status,
                          ) && (
                            <button
                              className="admin-cancel-action"
                              type="button"
                              disabled={isProcessing}
                              onClick={() =>
                                handleCancellation(booking)
                              }
                            >
                              Cancel
                            </button>
                          )}

                          {!nextAction &&
                            !CANCELLABLE_STATUSES.includes(
                              booking.status,
                            ) && (
                              <span className="admin-no-action">
                                No action required
                              </span>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

export default ManageBookingsPage;