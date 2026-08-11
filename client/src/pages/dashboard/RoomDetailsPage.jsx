import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { createBooking } from "../../services/bookingService";
import { getRoomById } from "../../services/roomService";
import "../RoomDetailsPage.css";

/*
 * RoomDetailsPage displays complete information about the room
 * selected from the rooms listing page.
 */
function RoomDetailsPage() {
  /*
   * roomId comes from the dynamic URL:
   *
   * /rooms/:roomId
   */
  const { roomId } = useParams();

  /*
   * room stores the selected room returned by the backend.
   */
  const [room, setRoom] = useState(null);

  /*
   * loading controls the loading message while the API request
   * is being processed.
   */
  const [loading, setLoading] = useState(true);

  /*
   * error stores a readable message when the request fails.
   */
  const [error, setError] = useState("");

  /*
 * Store the values entered into the booking form.
 */
    const [bookingForm, setBookingForm] = useState({
    checkInDate: "",
    checkOutDate: "",
    numberOfGuests: 1,
    specialRequest: "",
    });

    /*
    * Controls whether the booking request is being submitted.
    */
    const [submittingBooking, setSubmittingBooking] =
    useState(false);

    /*
    * Stores a successful booking response.
    */
    const [bookingSuccess, setBookingSuccess] = useState("");

    /*
    * Stores booking validation or API errors.
    */
    const [bookingError, setBookingError] = useState("");

  /*
   * Load the selected room whenever roomId changes.
   */
  useEffect(() => {
    loadRoom();
  }, [roomId]);

  /*
   * Request one room from:
   *
   * GET /api/rooms/:id
   */
  async function loadRoom() {
    try {
      setLoading(true);
      setError("");

      const response = await getRoomById(roomId);

      /*
       * This supports either of these backend responses:
       *
       * { success: true, room: {...} }
       *
       * or a room object returned directly.
       */
      const selectedRoom = response.room ?? response;

      setRoom(selectedRoom);
    } catch (requestError) {
      setRoom(null);

      setError(
        requestError.message ||
          "Unable to load the selected room.",
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * Display prices using Kenyan shillings.
   */
  function formatPrice(price) {
    const numericPrice = Number(price);

    if (Number.isNaN(numericPrice)) {
      return price;
    }

    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      maximumFractionDigits: 0,
    }).format(numericPrice);
  }

  if (loading) {
    return (
      <main className="room-details-page">
        <div className="room-details-message">
          <div className="room-details-spinner" />

          <p>Loading room details...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="room-details-page">
        <div className="room-details-message room-details-error">
          <h1>Unable to load room</h1>

          <p>{error}</p>

          <div className="room-message-actions">
            <button type="button" onClick={loadRoom}>
              Try again
            </button>

            <Link to="/rooms">Back to rooms</Link>
          </div>
        </div>
      </main>
    );
  }

  if (!room) {
    return (
      <main className="room-details-page">
        <div className="room-details-message">
          <h1>Room not found</h1>

          <p>The selected room could not be found.</p>

          <Link to="/rooms">Back to rooms</Link>
        </div>
      </main>
    );
  }

    /*
    * Return today's date in YYYY-MM-DD format.
    *
    * This is used to prevent users from selecting a past
    * check-in date.
    */
    function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
    }

    /*
    * Update one booking form field.
    */
    function handleBookingChange(event) {
    const { name, value } = event.target;

    setBookingForm((currentForm) => ({
        ...currentForm,

        /*
        * Store the guest count as a number.
        */
        [name]:
        name === "numberOfGuests"
            ? Number(value)
            : value,
    }));

    /*
    * Remove old messages after the user changes the form.
    */
    setBookingError("");
    setBookingSuccess("");
    }

    /*
    * Calculate the number of nights selected by the customer.
    */
    function calculateNumberOfNights() {
    if (
        !bookingForm.checkInDate ||
        !bookingForm.checkOutDate
    ) {
        return 0;
    }

    const checkIn = new Date(
        `${bookingForm.checkInDate}T00:00:00`,
    );

    const checkOut = new Date(
        `${bookingForm.checkOutDate}T00:00:00`,
    );

    const differenceInMilliseconds = checkOut - checkIn;

    if (differenceInMilliseconds <= 0) {
        return 0;
    }

    return Math.ceil(
        differenceInMilliseconds / (1000 * 60 * 60 * 24),
    );
    }

        /*
        * Submit the selected room and booking details to the backend.
        */
        async function handleBookingSubmit(event) {
        event.preventDefault();

        try {
            setBookingError("");
            setBookingSuccess("");

            if (
            !bookingForm.checkInDate ||
            !bookingForm.checkOutDate
            ) {
            setBookingError(
                "Please select both check-in and check-out dates.",
            );

            return;
            }

            if (
            bookingForm.checkOutDate <= bookingForm.checkInDate
            ) {
            setBookingError(
                "Check-out date must be later than check-in date.",
            );

            return;
            }

            if (
            bookingForm.numberOfGuests < 1 ||
            bookingForm.numberOfGuests > Number(room.capacity)
            ) {
            setBookingError(
                `This room can accommodate between 1 and ${room.capacity} guests.`,
            );

            return;
            }

            setSubmittingBooking(true);

            const response = await createBooking({
            roomId: room.id,
            checkInDate: bookingForm.checkInDate,
            checkOutDate: bookingForm.checkOutDate,
            numberOfGuests: bookingForm.numberOfGuests,
            specialRequest: bookingForm.specialRequest.trim(),
            });

            const createdBooking =
            response.booking ?? response;

            setBookingSuccess(
            `Booking created successfully. Status: ${
                createdBooking.status || "PENDING"
            }.`,
            );

            /*
            * Clear the form after a successful booking.
            */
            setBookingForm({
            checkInDate: "",
            checkOutDate: "",
            numberOfGuests: 1,
            specialRequest: "",
            });
        } catch (requestError) {
            setBookingError(
            requestError.message ||
                "Unable to create the booking.",
            );
        } finally {
            setSubmittingBooking(false);
        }
        }

  return (
    <main className="room-details-page">
      <section className="room-details-container">
        <Link className="back-to-rooms" to="/rooms">
          ← Back to rooms
        </Link>

        <div className="room-details-layout">
          <section className="room-details-image">
            <div className="room-image-content">
              <span>Room {room.roomNumber}</span>

              <p>
                {room.name ||
                  room.type ||
                  room.category ||
                  "Hotel Room"}
              </p>
            </div>
          </section>

          <section className="room-information">
            <div className="room-details-heading">
              <div>
                <p className="room-details-number">
                  Room {room.roomNumber}
                </p>

                <h1>
                  {room.name ||
                    room.type ||
                    room.category ||
                    "Hotel Room"}
                </h1>
              </div>

              <span
                className={`details-status details-status-${room.status?.toLowerCase()}`}
              >
                {room.status?.replaceAll("_", " ")}
              </span>
            </div>

            <p className="room-details-description">
              {room.description ||
                "A comfortable hotel room prepared to give guests a relaxing and enjoyable stay."}
            </p>

            <div className="room-features">
              <article>
                <span>Room number</span>
                <strong>{room.roomNumber}</strong>
              </article>

              <article>
                <span>Maximum guests</span>
                <strong>
                  {room.capacity} guest
                  {Number(room.capacity) === 1 ? "" : "s"}
                </strong>
              </article>

              <article>
                <span>Room category</span>
                <strong>{room.category || "Standard"}</strong>
              </article>

              <article>
                <span>Availability</span>
                <strong>
                  {room.status?.replaceAll("_", " ")}
                </strong>
              </article>
            </div>

                <div className="room-price-section">
                <div>
                    <span>Price per night</span>

                    <strong>
                    {formatPrice(
                        room.pricePerNight ?? room.price,
                    )}
                    </strong>
                </div>

                <div className="booking-estimate">
                    <span>Selected stay</span>

                    <strong>
                    {calculateNumberOfNights()} night
                    {calculateNumberOfNights() === 1 ? "" : "s"}
                    </strong>
                </div>
                </div>

                {room.status === "AVAILABLE" ? (
                <form
                    className="room-booking-form"
                    onSubmit={handleBookingSubmit}
                >
                    <div className="booking-form-heading">
                    <h2>Book this room</h2>

                    <p>
                        Select your stay dates and enter the number of guests.
                    </p>
                    </div>

                    {bookingError && (
                    <div className="booking-alert booking-alert-error">
                        {bookingError}
                    </div>
                    )}

                    {bookingSuccess && (
                    <div className="booking-alert booking-alert-success">
                        {bookingSuccess}
                    </div>
                    )}

                    <div className="booking-form-grid">
                    <label>
                        Check-in date

                        <input
                        type="date"
                        name="checkInDate"
                        value={bookingForm.checkInDate}
                        min={getTodayDate()}
                        onChange={handleBookingChange}
                        required
                        />
                    </label>

                    <label>
                        Check-out date

                        <input
                        type="date"
                        name="checkOutDate"
                        value={bookingForm.checkOutDate}
                        min={
                            bookingForm.checkInDate ||
                            getTodayDate()
                        }
                        onChange={handleBookingChange}
                        required
                        />
                    </label>

                    <label>
                        Number of guests

                        <input
                        type="number"
                        name="numberOfGuests"
                        value={bookingForm.numberOfGuests}
                        min="1"
                        max={room.capacity}
                        onChange={handleBookingChange}
                        required
                        />

                        <small>
                        Maximum capacity: {room.capacity} guest
                        {Number(room.capacity) === 1 ? "" : "s"}
                        </small>
                    </label>

                    <label className="special-request-field">
                        Special request

                        <textarea
                        name="specialRequest"
                        value={bookingForm.specialRequest}
                        onChange={handleBookingChange}
                        rows="4"
                        maxLength="500"
                        placeholder="For example: late arrival or a quiet room"
                        />

                        <small>
                        {bookingForm.specialRequest.length}/500 characters
                        </small>
                    </label>
                    </div>

                    <button
                    className="submit-booking-button"
                    type="submit"
                    disabled={submittingBooking}
                    >
                    {submittingBooking
                        ? "Creating booking..."
                        : "Confirm booking"}
                    </button>
                </form>
                ) : (
                <div className="room-unavailable-message">
                    This room is currently unavailable for booking.
                </div>
                )}
          </section>
        </div>
      </section>
    </main>
  );
}

export default RoomDetailsPage;