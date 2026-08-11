/*
 * Base address of the Express authentication API.
 *
 * During development:
 * React runs on http://localhost:5173
 * Express runs on http://localhost:5000
 */
const AUTH_API_URL = "http://localhost:5000/api/auth";

/*
 * A reusable helper for sending requests to the authentication API.
 *
 * It:
 * 1. Sends JSON data.
 * 2. Converts the response into JavaScript.
 * 3. Throws an understandable error when the request fails.
 */
async function sendAuthRequest(endpoint, options = {}) {
  const response = await fetch(`${AUTH_API_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  /*
   * fetch() does not automatically throw an error for responses
   * such as 400, 401 or 500, so we check response.ok ourselves.
   */
  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
}

/*
 * Send a new customer's information to the registration endpoint.
 */
export function registerCustomer(customerData) {
  return sendAuthRequest("/register", {
    method: "POST",
    body: JSON.stringify(customerData),
  });
}

/*
 * Send login credentials to the backend.
 */
export function loginCustomer(credentials) {
  return sendAuthRequest("/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

/*
 * Request the currently authenticated user's profile.
 *
 * The token is sent using the Bearer authentication format
 * expected by the backend protectRoute middleware.
 */
export function getCurrentUser(token) {
  return sendAuthRequest("/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}