import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/authRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import path from "path";

/*
 * Create the Express application.
 *
 * The Express application receives requests from the React frontend
 * and returns responses such as hotel rooms, bookings and food orders.
 */
const app = express();

/*
 * Helmet adds security-related HTTP headers.
 *
 * These headers help protect the application from common
 * browser-based security risks.
 */
app.use(helmet());

/*
 * CORS allows the React frontend running on port 5173
 * to communicate with the Express backend running on port 5000.
 */
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

/*
 * This middleware converts incoming JSON data into a JavaScript object.
 *
 * After it runs, submitted information can be accessed using req.body.
 */
app.use(express.json());

/*
 * This middleware allows Express to read data submitted
 * using standard HTML forms.
 */
app.use(express.urlencoded({ extended: true }));

/*
 * Morgan displays information about incoming requests
 * in the terminal during development.
 */
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

/*
 * Expose uploaded images as static files.
 *
 * Example physical file:
 * server/uploads/rooms/photo.jpg
 *
 * Becomes accessible at:
 * http://localhost:5000/uploads/rooms/photo.jpg
 */
app.use(
  "/uploads",
  express.static(
    path.resolve("uploads"),
  ),
);

/*
 * Health-check route.
 *
 * This route helps us confirm that the backend server is running.
 */

/*
 * Mount authentication routes.
 *
 * Routes inside authRoutes will begin with /api/auth.
 *
 * Examples:
 * POST /api/auth/register
 * POST /api/auth/login
 * GET  /api/auth/me
 */
app.use("/api/auth", authRoutes);

/*
 * Room API routes.
 *
 * Examples:
 * GET  /api/rooms
 * POST /api/rooms
 */
app.use("/api/rooms", roomRoutes);

/*
 * Booking API routes.
 *
 * Examples:
 * GET  /api/bookings
 * POST /api/bookings
 */
app.use("/api/bookings", bookingRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Hotel Management API is running successfully.",
    timestamp: new Date().toISOString(),
  });
});

/*
 * This middleware handles requests made to routes that do not exist.
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} was not found.`,
  });
});

/*
 * Global error-handling middleware.
 *
 * It catches errors passed from other parts of the application
 * and returns a consistent JSON error response.
 */
app.use((error, req, res, next) => {
  console.error("Application error:", error);

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "An unexpected server error occurred.",
  });
});

export default app;