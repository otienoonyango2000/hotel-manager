import express from "express";
import {
  loginUser,
  registerUser,
} from "../controllers/authController.js";
import { protectRoute } from "../middleware/authMiddleware.js";

/*
 * Create a router specifically for authentication endpoints.
 */
const router = express.Router();

/*
 * Public registration route.
 */
router.post("/register", registerUser);

/*
 * Public login route.
 */
router.post("/login", loginUser);

/*
 * Protected profile route.
 *
 * protectRoute checks the token before the route handler runs.
 */
router.get("/me", protectRoute, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;