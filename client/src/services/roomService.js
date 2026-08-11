/*
 * Base URL for the backend API.
 *
 * Vite exposes environment variables that begin with VITE_.
 * If VITE_API_URL is missing, the service falls back to the
 * local Express server.
 */
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/*
 * This key matches the JWT storage key used by AuthContext.
 */
const TOKEN_STORAGE_KEY = "hotel_auth_token";

/*
 * Read the logged-in user's JWT for protected room operations.
 */
function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

/*
 * Build the standard headers used by room API requests.
 *
 * includeAuth determines whether the Bearer token should be added.
 */
function buildHeaders(includeAuth = false) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (includeAuth) {
    const token = getAuthToken();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  return headers;
}

/*
 * Convert an API error response into a readable JavaScript Error.
 *
 * This lets React components display messages returned by the
 * backend, such as "Room not found" or "Invalid room status".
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
      data?.message || "Something went wrong while processing the request.",
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

/*
 * Get all active rooms.
 *
 * Optional filters:
 * - status
 * - category
 * - capacity
 *
 * Example:
 * getRooms({ status: "AVAILABLE", capacity: 2 })
 */
export async function getRooms(filters = {}) {
  const query = new URLSearchParams();

  if (filters.status) {
    query.set("status", filters.status);
  }

  if (filters.category) {
    query.set("category", filters.category);
  }

  if (filters.capacity) {
    query.set("capacity", String(filters.capacity));
  }

  const queryString = query.toString();

  const url = queryString
    ? `${API_BASE_URL}/rooms?${queryString}`
    : `${API_BASE_URL}/rooms`;

  const response = await fetch(url, {
    method: "GET",
    headers: buildHeaders(false),
  });

  return handleApiResponse(response);
}

/*
 * Get one room using its database ID.
 *
 * Public endpoint:
 * GET /api/rooms/:id
 */
export async function getRoomById(roomId) {
  if (!roomId) {
    throw new Error("Room ID is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/rooms/${encodeURIComponent(roomId)}`,
    {
      method: "GET",
      headers: buildHeaders(false),
    },
  );

  return handleApiResponse(response);
}

/*
 * Create a new room.
 *
 * Admin-only endpoint:
 * POST /api/rooms
 */
export async function createRoom(roomData) {
  if (!roomData) {
    throw new Error("Room data is required.");
  }

  const response = await fetch(`${API_BASE_URL}/rooms`, {
    method: "POST",
    headers: buildHeaders(true),
    body: JSON.stringify(roomData),
  });

  return handleApiResponse(response);
}

/*
 * Update an existing room.
 *
 * Admin-only endpoint:
 * PATCH /api/rooms/:id
 */
export async function updateRoom(roomId, roomData) {
  if (!roomId) {
    throw new Error("Room ID is required.");
  }

  if (!roomData) {
    throw new Error("Room update data is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/rooms/${encodeURIComponent(roomId)}`,
    {
      method: "PATCH",
      headers: buildHeaders(true),
      body: JSON.stringify(roomData),
    },
  );

  return handleApiResponse(response);
}

/*
 * Soft-delete a room.
 *
 * The backend does not permanently remove the room. It marks it
 * inactive and changes its status to OUT_OF_SERVICE so booking
 * history is preserved.
 *
 * Admin-only endpoint:
 * DELETE /api/rooms/:id
 */
export async function deleteRoom(roomId) {
  if (!roomId) {
    throw new Error("Room ID is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/rooms/${encodeURIComponent(roomId)}`,
    {
      method: "DELETE",
      headers: buildHeaders(true),
    },
  );

  return handleApiResponse(response);
}