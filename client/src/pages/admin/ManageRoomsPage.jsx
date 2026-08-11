import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  createRoom,
  deleteRoom,
  getRooms,
  updateRoom,
} from "../../services/roomService.js";

import "./ManageRoomsPage.css";

/*
 * Room statuses supported by the backend.
 */
const ROOM_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "MAINTENANCE",
  "OUT_OF_SERVICE",
];

/*
 * Initial values used when creating a new hotel room.
 */
const EMPTY_ROOM_FORM = {
  roomNumber: "",
  name: "",
  description: "",
  pricePerNight: "",
  capacity: "",
  category: "",
  status: "AVAILABLE",
};

/*
 * ManageRoomsPage allows administrators to create, view,
 * update and deactivate hotel rooms.
 */
function ManageRoomsPage() {
  /*
   * Stores rooms returned by the backend.
   */
  const [rooms, setRooms] = useState([]);

  /*
   * Controls the initial room loading state.
   */
  const [loading, setLoading] = useState(true);

  /*
   * Stores API or validation errors.
   */
  const [error, setError] = useState("");

  /*
   * Stores successful operation messages.
   */
  const [successMessage, setSuccessMessage] =
    useState("");

  /*
   * Controls whether the create/edit form is displayed.
   */
  const [showRoomForm, setShowRoomForm] =
    useState(false);

  /*
   * Stores the ID of the room currently being edited.
   *
   * null means the form is creating a new room.
   */
  const [editingRoomId, setEditingRoomId] =
    useState(null);

  /*
   * Stores form values.
   */
  const [roomForm, setRoomForm] =
    useState(EMPTY_ROOM_FORM);

  /*
   * Prevents duplicate submission while an API request
   * is being processed.
   */
  const [submitting, setSubmitting] =
    useState(false);

  /*
   * Stores the room currently being deleted.
   */
  const [deletingRoomId, setDeletingRoomId] =
    useState(null);

  /*
   * Load rooms from the backend.
   *
   * No status filter is passed, so the backend returns
   * all active rooms.
   */
  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getRooms();

      const roomList = Array.isArray(response)
        ? response
        : response.rooms || [];

      setRooms(roomList);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load hotel rooms.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /*
   * Load the room list when the page first opens.
   */
  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  /*
   * Format money using Kenyan shillings.
   */
  function formatPrice(amount) {
    const value = Number(amount);

    if (Number.isNaN(value)) {
      return amount;
    }

    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      maximumFractionDigits: 0,
    }).format(value);
  }

  /*
   * Convert statuses such as OUT_OF_SERVICE
   * into readable text.
   */
  function formatStatus(status) {
    return status?.replaceAll("_", " ") || "";
  }

  /*
   * Update one form field.
   */
  function handleInputChange(event) {
    const { name, value } = event.target;

    setRoomForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setError("");
    setSuccessMessage("");
  }

  /*
   * Open an empty form for creating a room.
   */
  function openCreateRoomForm() {
    setEditingRoomId(null);
    setRoomForm(EMPTY_ROOM_FORM);
    setError("");
    setSuccessMessage("");
    setShowRoomForm(true);
  }

  /*
   * Fill the form with an existing room's information.
   */
  function openEditRoomForm(room) {
    setEditingRoomId(room.id);

    setRoomForm({
      roomNumber: room.roomNumber || "",
      name: room.name || "",
      description: room.description || "",
      pricePerNight:
        room.pricePerNight?.toString() || "",
      capacity:
        room.capacity?.toString() || "",
      category: room.category || "",
      status: room.status || "AVAILABLE",
    });

    setError("");
    setSuccessMessage("");
    setShowRoomForm(true);
  }

  /*
   * Close the create/edit form and clear its state.
   */
  function closeRoomForm() {
    if (submitting) {
      return;
    }

    setShowRoomForm(false);
    setEditingRoomId(null);
    setRoomForm(EMPTY_ROOM_FORM);
  }

  /*
   * Create or update a room depending on whether
   * editingRoomId currently contains a room ID.
   */
  async function handleRoomSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    const price = Number(
      roomForm.pricePerNight,
    );

    const capacity = Number(roomForm.capacity);

    /*
     * Perform basic frontend validation before
     * sending data to Express.
     */
    if (
      !roomForm.roomNumber.trim() ||
      !roomForm.name.trim() ||
      !roomForm.category.trim()
    ) {
      setError(
        "Room number, room name and category are required.",
      );
      return;
    }

    if (
      !Number.isFinite(price) ||
      price <= 0
    ) {
      setError(
        "Price per night must be greater than zero.",
      );
      return;
    }

    if (
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      setError(
        "Capacity must be a positive whole number.",
      );
      return;
    }

    const roomData = {
      roomNumber:
        roomForm.roomNumber.trim(),

      name: roomForm.name.trim(),

      description:
        roomForm.description.trim(),

      pricePerNight: price,

      capacity,

      category:
        roomForm.category
          .trim()
          .toUpperCase(),

      status: roomForm.status,
    };

    try {
      setSubmitting(true);

      if (editingRoomId) {
        /*
         * Update the selected room.
         */
        const response = await updateRoom(
          editingRoomId,
          roomData,
        );

        const updatedRoom =
          response.room ?? response;

        setRooms((currentRooms) =>
          currentRooms.map((room) =>
            room.id === editingRoomId
              ? updatedRoom
              : room,
          ),
        );

        setSuccessMessage(
          "Room updated successfully.",
        );
      } else {
        /*
         * Create a brand-new room.
         */
        const response =
          await createRoom(roomData);

        const newRoom =
          response.room ?? response;

        setRooms((currentRooms) => [
          ...currentRooms,
          newRoom,
        ]);

        setSuccessMessage(
          "Room created successfully.",
        );
      }

      setShowRoomForm(false);
      setEditingRoomId(null);
      setRoomForm(EMPTY_ROOM_FORM);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to save the room.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
   * Soft-delete/deactivate a room.
   *
   * The backend keeps the database record so previous
   * booking history is preserved.
   */
  async function handleDeleteRoom(room) {
    const confirmed = window.confirm(
      `Remove Room ${room.roomNumber} from active hotel rooms?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingRoomId(room.id);
      setError("");
      setSuccessMessage("");

      await deleteRoom(room.id);

      /*
       * Since getRooms returns only active rooms,
       * remove the deactivated room from this list.
       */
      setRooms((currentRooms) =>
        currentRooms.filter(
          (currentRoom) =>
            currentRoom.id !== room.id,
        ),
      );

      setSuccessMessage(
        `Room ${room.roomNumber} removed successfully.`,
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to remove the room.",
      );
    } finally {
      setDeletingRoomId(null);
    }
  }

  return (
    <section className="manage-rooms-page">
      <header className="manage-rooms-header">
        <div>
          <p className="manage-rooms-eyebrow">
            Hotel room administration
          </p>

          <h1>Room Management</h1>

          <p>
            Create rooms, update prices,
            manage availability and remove rooms
            from active hotel inventory.
          </p>
        </div>

        <div className="manage-room-header-actions">
          <button
            className="refresh-room-button"
            type="button"
            onClick={loadRooms}
            disabled={loading}
          >
            {loading
              ? "Refreshing..."
              : "Refresh"}
          </button>

          <button
            className="create-room-button"
            type="button"
            onClick={openCreateRoomForm}
          >
            + Add room
          </button>
        </div>
      </header>

      {error && (
        <div
          className="room-admin-alert room-admin-error"
          role="alert"
        >
          <div>
            <strong>
              Unable to complete the request
            </strong>

            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
          >
            Close
          </button>
        </div>
      )}

      {successMessage && (
        <div
          className="room-admin-alert room-admin-success"
          role="status"
        >
          <div>
            <strong>
              Operation completed
            </strong>

            <span>{successMessage}</span>
          </div>

          <button
            type="button"
            onClick={() =>
              setSuccessMessage("")
            }
          >
            Close
          </button>
        </div>
      )}

      <section className="room-admin-summary">
        <article>
          <span>Active rooms</span>
          <strong>{rooms.length}</strong>
        </article>

        <article>
          <span>Available</span>

          <strong>
            {
              rooms.filter(
                (room) =>
                  room.status === "AVAILABLE",
              ).length
            }
          </strong>
        </article>

        <article>
          <span>Occupied</span>

          <strong>
            {
              rooms.filter(
                (room) =>
                  room.status === "OCCUPIED",
              ).length
            }
          </strong>
        </article>

        <article>
          <span>Maintenance</span>

          <strong>
            {
              rooms.filter(
                (room) =>
                  room.status === "MAINTENANCE",
              ).length
            }
          </strong>
        </article>
      </section>

      {loading && (
        <section className="manage-room-state">
          <div className="manage-room-spinner" />

          <h2>Loading hotel rooms</h2>

          <p>
            Please wait while the room records
            are retrieved.
          </p>
        </section>
      )}

      {!loading && rooms.length === 0 && (
        <section className="manage-room-state">
          <div className="empty-room-admin-icon">
            R
          </div>

          <h2>No active rooms found</h2>

          <p>
            Add your first hotel room to begin
            managing room inventory.
          </p>

          <button
            type="button"
            onClick={openCreateRoomForm}
          >
            Add room
          </button>
        </section>
      )}

      {!loading && rooms.length > 0 && (
        <div className="admin-room-grid">
          {rooms.map((room) => (
            <article
              className="admin-room-card"
              key={room.id}
            >
              <div className="admin-room-card-image">
                {room.imageUrl ? (
                  <img
                    src={room.imageUrl}
                    alt={room.name}
                  />
                ) : (
                  <div className="admin-room-placeholder">
                    <span>
                      Room {room.roomNumber}
                    </span>
                  </div>
                )}

                <span
                  className={`admin-room-status admin-room-status-${room.status?.toLowerCase()}`}
                >
                  {formatStatus(room.status)}
                </span>
              </div>

              <div className="admin-room-card-content">
                <p className="admin-room-number">
                  Room {room.roomNumber}
                </p>

                <h2>{room.name}</h2>

                <p className="admin-room-description">
                  {room.description ||
                    "No room description has been provided."}
                </p>

                <div className="admin-room-information">
                  <div>
                    <span>Category</span>
                    <strong>
                      {room.category}
                    </strong>
                  </div>

                  <div>
                    <span>Capacity</span>
                    <strong>
                      {room.capacity} guest
                      {Number(room.capacity) === 1
                        ? ""
                        : "s"}
                    </strong>
                  </div>
                </div>

                <div className="admin-room-card-footer">
                  <div className="admin-room-price">
                    <span>Price per night</span>

                    <strong>
                      {formatPrice(
                        room.pricePerNight,
                      )}
                    </strong>
                  </div>

                  <div className="admin-room-actions">
                    <button
                      className="edit-room-button"
                      type="button"
                      onClick={() =>
                        openEditRoomForm(room)
                      }
                    >
                      Edit
                    </button>

                    <button
                      className="delete-room-button"
                      type="button"
                      disabled={
                        deletingRoomId === room.id
                      }
                      onClick={() =>
                        handleDeleteRoom(room)
                      }
                    >
                      {deletingRoomId === room.id
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/*
       * Create/Edit room modal.
       */}
      {showRoomForm && (
        <div
          className="room-form-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeRoomForm();
            }
          }}
        >
          <section
            className="room-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="roomFormTitle"
          >
            <header className="room-form-modal-header">
              <div>
                <p>
                  {editingRoomId
                    ? "Update room"
                    : "New hotel room"}
                </p>

                <h2 id="roomFormTitle">
                  {editingRoomId
                    ? "Edit room details"
                    : "Create room"}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close room form"
                onClick={closeRoomForm}
              >
                ×
              </button>
            </header>

            <form
              className="admin-room-form"
              onSubmit={handleRoomSubmit}
            >
              <div className="admin-room-form-row">
                <label>
                  Room number

                  <input
                    type="text"
                    name="roomNumber"
                    value={
                      roomForm.roomNumber
                    }
                    onChange={
                      handleInputChange
                    }
                    placeholder="101"
                    required
                  />
                </label>

                <label>
                  Room category

                  <input
                    type="text"
                    name="category"
                    value={roomForm.category}
                    onChange={
                      handleInputChange
                    }
                    placeholder="STANDARD"
                    required
                  />
                </label>
              </div>

              <label>
                Room name

                <input
                  type="text"
                  name="name"
                  value={roomForm.name}
                  onChange={
                    handleInputChange
                  }
                  placeholder="Standard Double Room"
                  required
                />
              </label>

              <label>
                Description

                <textarea
                  name="description"
                  value={
                    roomForm.description
                  }
                  onChange={
                    handleInputChange
                  }
                  rows="4"
                  placeholder="Describe the room and its features..."
                />
              </label>

              <div className="admin-room-form-row">
                <label>
                  Price per night (KES)

                  <input
                    type="number"
                    name="pricePerNight"
                    value={
                      roomForm.pricePerNight
                    }
                    onChange={
                      handleInputChange
                    }
                    min="1"
                    step="1"
                    placeholder="5000"
                    required
                  />
                </label>

                <label>
                  Maximum guests

                  <input
                    type="number"
                    name="capacity"
                    value={
                      roomForm.capacity
                    }
                    onChange={
                      handleInputChange
                    }
                    min="1"
                    step="1"
                    placeholder="2"
                    required
                  />
                </label>
              </div>

              <label>
                Room status

                <select
                  name="status"
                  value={roomForm.status}
                  onChange={
                    handleInputChange
                  }
                >
                  {ROOM_STATUSES.map(
                    (status) => (
                      <option
                        key={status}
                        value={status}
                      >
                        {formatStatus(
                          status,
                        )}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <div className="admin-room-form-actions">
                <button
                  className="cancel-room-form-button"
                  type="button"
                  onClick={closeRoomForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  className="save-room-button"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editingRoomId
                      ? "Save changes"
                      : "Create room"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default ManageRoomsPage;