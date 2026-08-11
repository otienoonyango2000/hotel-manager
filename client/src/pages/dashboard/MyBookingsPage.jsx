import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  cancelBooking,
  getMyBookings,
} from "../../services/bookingService.js";

import "./MyBookingsPage.css";

/*
 * Booking statuses that customers are allowed to cancel.
 *
 * Once a guest has checked in, checked out or already cancelled,
 * the cancellation action is no longer available.
 */
const CANCELLABLE_STATUSES = [
  "PENDING",
  "CONFIRMED",
];

/*
 * MyBookingsPage displays every room booking belonging
 * to the currently authenticated customer.
 */
function MyBookingsPage() {
  const navigate = useNavigate();

  /*
   * Stores all bookings returned by the backend.
   */
  const [bookings, setBookings] = useState([]);

  /*
   * loading controls the initial page-loading state.
   */
  const [loading, setLoading] = useState(true);

  /*
   * Stores an API error shown to the customer.
   */
  const [error, setError] = useState("");

  /*
   * Stores a successful cancellation message.
   */
  const [successMessage, setSuccessMessage] = useState("");

  /*
   * Stores the ID of the booking currently being cancelled.
   *
   * This lets us disable only the relevant cancellation button.
   */
  const [cancellingBookingId, setCancellingBookingId] =
    useState(null);

  /*
   * Load the authenticated customer's booking history.
   */
  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyBookings();

      /*
       * The backend returns:
       *
       * {
       *   success: true,
       *   count: number,
       *   bookings: [...]
       * }
       */
      const bookingList = Array.isArray(response)
        ? response
        : response.bookings || [];

      setBookings(bookingList);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load your bookings.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /*
   * Fetch bookings when the page first opens.
   */
  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  /*
   * Convert an ISO date into a customer-friendly format.
   *
   * Example:
   * 2026-08-10T00:00:00.000Z becomes 10 August 2026.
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
      month: "long",
      year: "numeric",
    }).format(date);
  }

  /*
   * Format booking amounts using Kenyan shillings.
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
   * Convert database status names into readable text.
   *
   * Example:
   * CHECKED_IN becomes CHECKED IN.
   */
  function formatStatus(status) {
    return status?.replaceAll("_", " ") || "UNKNOWN";
  }

  /*
   * Check whether the customer is still allowed to cancel
   * the selected booking.
   */
  function canCancelBooking(booking) {
    return CANCELLABLE_STATUSES.includes(
      booking.status,
    );
  }

  /*
   * Ask for confirmation, then send the cancellation request.
   */
  async function handleCancelBooking(booking) {
    const confirmed = window.confirm(
      `Cancel your booking for Room ${
        booking.room?.roomNumber || ""
      }?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setCancellingBookingId(booking.id);

      await cancelBooking(booking.id);

      /*
       * Update the affected booking immediately instead of
       * waiting for another complete API request.
       */
      setBookings((currentBookings) =>
        currentBookings.map((currentBooking) =>
          currentBooking.id === booking.id
            ? {
                ...currentBooking,
                status: "CANCELLED",
              }
            : currentBooking,
        ),
      );

      setSuccessMessage(
        "Booking cancelled successfully.",
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to cancel the booking.",
      );
    } finally {
      setCancellingBookingId(null);
    }
  }

  /*
   * Display a loading card while waiting for the API.
   */
  if (loading) {
    return (
      <section className="my-bookings-page">
        <div className="bookings-state-card">
          <div className="bookings-spinner" />

          <h2>Loading your bookings</h2>

          <p>
            Please wait while we retrieve your booking history.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="my-bookings-page">
      <header className="my-bookings-header">
        <div>
          <p className="bookings-eyebrow">
            Customer reservations
          </p>

          <h1>My Bookings</h1>

          <p>
            View your hotel stays, booking status and room charges.
          </p>
        </div>

        <button
          className="new-booking-button"
          type="button"
          onClick={() => navigate("/rooms")}
        >
          Book another room
        </button>
      </header>

      {error && (
        <div
          className="bookings-alert bookings-alert-error"
          role="alert"
        >
          <div>
            <strong>Something went wrong</strong>
            <span>{error}</span>
          </div>

          <button type="button" onClick={loadBookings}>
            Try again
          </button>
        </div>
      )}

      {successMessage && (
        <div
          className="bookings-alert bookings-alert-success"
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

      {!error && bookings.length === 0 && (
        <div className="bookings-state-card">
          <div className="empty-booking-icon">B</div>

          <h2>You have no bookings yet</h2>

          <p>
            Browse the available hotel rooms and create your first
            reservation.
          </p>

          <button
            type="button"
            onClick={() => navigate("/rooms")}
          >
            Browse rooms
          </button>
        </div>
      )}

      {bookings.length > 0 && (
        <>
          <section className="booking-summary-bar">
            <article>
              <span>Total bookings</span>
              <strong>{bookings.length}</strong>
            </article>

            <article>
              <span>Pending</span>

              <strong>
                {
                  bookings.filter(
                    (booking) =>
                      booking.status === "PENDING",
                  ).length
                }
              </strong>
            </article>

            <article>
              <span>Confirmed</span>

              <strong>
                {
                  bookings.filter(
                    (booking) =>
                      booking.status === "CONFIRMED",
                  ).length
                }
              </strong>
            </article>

            <article>
              <span>Completed</span>

              <strong>
                {
                  bookings.filter(
                    (booking) =>
                      booking.status === "CHECKED_OUT",
                  ).length
                }
              </strong>
            </article>
          </section>

          <div className="booking-card-list">
            {bookings.map((booking) => {
              const room = booking.room || {};

              return (
                <article
                  className="customer-booking-card"
                  key={booking.id}
                >
                  <div className="booking-room-panel">
                    <div className="booking-room-number">
                      Room {room.roomNumber || "—"}
                    </div>

                    <div>
                      <p>{room.category || "Hotel room"}</p>

                      <h2>
                        {room.name || "Reserved Room"}
                      </h2>
                    </div>
                  </div>

                  <div className="booking-information-panel">
                    <div className="booking-card-heading">
                      <div>
                        <p className="booking-reference-label">
                          Booking reference
                        </p>

                        <strong className="booking-reference">
                          {booking.id}
                        </strong>
                      </div>

                      <span
                        className={`booking-status booking-status-${booking.status?.toLowerCase()}`}
                      >
                        {formatStatus(booking.status)}
                      </span>
                    </div>

                    <div className="booking-date-grid">
                      <article>
                        <span>Check-in</span>
                        <strong>
                          {formatDate(
                            booking.checkInDate,
                          )}
                        </strong>
                      </article>

                      <article>
                        <span>Check-out</span>
                        <strong>
                          {formatDate(
                            booking.checkOutDate,
                          )}
                        </strong>
                      </article>

                      <article>
                        <span>Guests</span>
                        <strong>
                          {booking.numberOfGuests} guest
                          {Number(
                            booking.numberOfGuests,
                          ) === 1
                            ? ""
                            : "s"}
                        </strong>
                      </article>

                      <article>
                        <span>Length of stay</span>
                        <strong>
                          {booking.numberOfNights} night
                          {Number(
                            booking.numberOfNights,
                          ) === 1
                            ? ""
                            : "s"}
                        </strong>
                      </article>
                    </div>

                    {booking.specialRequest && (
                      <div className="booking-special-request">
                        <span>Special request</span>
                        <p>{booking.specialRequest}</p>
                      </div>
                    )}

                    <div className="booking-card-footer">
                      <div className="booking-price">
                        <span>Total amount</span>

                        <strong>
                          {formatPrice(
                            booking.totalAmount,
                          )}
                        </strong>

                        <small>
                          {formatPrice(
                            booking.pricePerNight,
                          )}{" "}
                          per night
                        </small>
                      </div>

                      <div className="booking-card-actions">
                        <button
                          className="view-booking-room-button"
                          type="button"
                          onClick={() =>
                            navigate(
                              `/rooms/${booking.roomId}`,
                            )
                          }
                        >
                          View room
                        </button>

                        {canCancelBooking(booking) && (
                          <button
                            className="cancel-booking-button"
                            type="button"
                            disabled={
                              cancellingBookingId ===
                              booking.id
                            }
                            onClick={() =>
                              handleCancelBooking(
                                booking,
                              )
                            }
                          >
                            {cancellingBookingId ===
                            booking.id
                              ? "Cancelling..."
                              : "Cancel booking"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default MyBookingsPage;