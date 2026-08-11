/*
 * Load variables from the .env file into process.env.
 *
 * This import must appear before files that use environment variables.
 */
import "dotenv/config";

import app from "./app.js";

/*
 * Read the server port from the .env file.
 *
 * Port 5000 is used when no PORT value has been provided.
 */
const PORT = process.env.PORT || 5000;

/*
 * Start the Express backend server.
 *
 * app.listen() allows the server to begin receiving HTTP requests.
 */
const server = app.listen(PORT, () => {
  console.log("==========================================");
  console.log(" Hotel Management API");
  console.log(` Server running on http://localhost:${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV || "development"}`);
  console.log("==========================================");
});

/*
 * Handle asynchronous errors that were not caught elsewhere.
 *
 * The server is closed safely before the Node.js process stops.
 */
process.on("unhandledRejection", (error) => {
  console.error("Unhandled promise rejection:", error);

  server.close(() => {
    process.exit(1);
  });
});