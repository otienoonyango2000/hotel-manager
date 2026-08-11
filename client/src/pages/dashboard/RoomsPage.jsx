import { useEffect, useState } from "react";
import { getRooms } from "../../services/roomService";
import { Link } from "react-router";
import "../RoomsPage.css";
/*
 * RoomsPage displays all rooms returned by the backend API.
 *
 * It handles:
 * - Loading state
 * - API errors
 * - Empty room results
 * - Room cards
 * - Basic room filtering
 */
function RoomsPage() {
  /*
   * rooms stores the room records received from the backend.
   */
  const [rooms, setRooms] = useState([]);

  /*
   * loading determines whether the API request is still running.
   */
  const [loading, setLoading] = useState(true);

  /*
   * error stores a readable API error message.
   */
  const [error, setError] = useState("");

  /*
   * statusFilter stores the room status selected by the user.
   */
  const [statusFilter, setStatusFilter] = useState("AVAILABLE");

  /*
   * Load rooms whenever the page first opens or the selected
   * status filter changes.
   */
  useEffect(() => {
    loadRooms();
  }, [statusFilter]);

  /*
   * Request rooms from the backend.
   */
  async function loadRooms() {
    try {
      setLoading(true);
      setError("");

      const response = await getRooms({
        status: statusFilter,
      });

      /*
       * Depending on your backend response structure, rooms may be
       * inside response.rooms or returned directly as an array.
       *
       * This fallback supports both formats.
       */
      const roomList = Array.isArray(response)
        ? response
        : response.rooms || [];

      setRooms(roomList);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load rooms. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * Format room prices consistently.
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

  return (
    <main className="rooms-page">
      <section className="rooms-hero">
        <div>
          <p className="rooms-eyebrow">Comfortable accommodation</p>

          <h1>Find the right room for your stay</h1>

          <p className="rooms-hero-text">
            Browse available hotel rooms, compare prices and choose
            the room that fits your needs.
          </p>
        </div>
      </section>

      <section className="rooms-section">
        <div className="rooms-toolbar">
          <div>
            <h2>Hotel Rooms</h2>

            <p>
              {loading
                ? "Loading rooms..."
                : `${rooms.length} room${
                    rooms.length === 1 ? "" : "s"
                  } found`}
            </p>
          </div>

          <label className="room-filter">
            Room status

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="AVAILABLE">Available</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="OUT_OF_SERVICE">
                Out of service
              </option>
            </select>
          </label>
        </div>

        {loading && (
          <div className="rooms-message">
            <div className="loading-spinner" />

            <p>Loading hotel rooms...</p>
          </div>
        )}

        {!loading && error && (
          <div className="rooms-message error-message">
            <h3>Unable to load rooms</h3>

            <p>{error}</p>

            <button type="button" onClick={loadRooms}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && rooms.length === 0 && (
          <div className="rooms-message">
            <h3>No rooms found</h3>

            <p>
              There are currently no rooms matching the selected
              status.
            </p>
          </div>
        )}

        {!loading && !error && rooms.length > 0 && (
          <div className="rooms-grid">
            {rooms.map((room) => (
              <article className="room-card" key={room.id}>
                <div className="room-image-placeholder">
                  <span>Room {room.roomNumber}</span>
                </div>

                <div className="room-card-content">
                  <div className="room-card-header">
                    <div>
                      <p className="room-number">
                        Room {room.roomNumber}
                      </p>

                      <h3>
                        {room.name ||
                          room.type ||
                          room.category ||
                          "Hotel Room"}
                      </h3>
                    </div>

                    <span
                      className={`room-status room-status-${room.status?.toLowerCase()}`}
                    >
                      {room.status?.replaceAll("_", " ")}
                    </span>
                  </div>

                  <p className="room-description">
                    {room.description ||
                      "A comfortable hotel room prepared for a relaxing stay."}
                  </p>

                  <div className="room-details">
                    <span>
                      Capacity: {room.capacity} guest
                      {Number(room.capacity) === 1 ? "" : "s"}
                    </span>

                    {room.category && (
                      <span>Category: {room.category}</span>
                    )}
                  </div>

                  <div className="room-card-footer">
                    <div>
                      <span className="price-label">
                        Price per night
                      </span>

                      <strong>
                        {formatPrice(
                          room.pricePerNight ?? room.price,
                        )}
                      </strong>
                    </div>

                    {room.status === "AVAILABLE" ? (
                    <Link
                        className="view-room-link"
                        to={`/rooms/${room.id}`}
                    >
                        View room
                    </Link>
                    ) : (
                    <button type="button" disabled>
                        Unavailable
                    </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default RoomsPage;