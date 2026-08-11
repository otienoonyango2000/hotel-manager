import express from "express";

import {
  createRoom,
  deleteRoom,
  getRoomById,
  getRooms,
  updateRoom,
} from "../controllers/roomController.js";

import {
  allowRoles,
  protectRoute,
} from "../middleware/authMiddleware.js";

import {
  deleteRoomImage,
  getRoomImages,
  setPrimaryRoomImage,
  uploadRoomImages,
} from "../controllers/roomImageController.js";

import uploadRoomImagesMiddleware from "../middleware/uploadMiddleware.js";

const router = express.Router();

/*
 * Public room routes.
 *
 * Customers do not need to log in before viewing rooms.
 */
router.get("/", getRooms);
router.get("/:id", getRoomById);

/*
 * Administrator-only routes.
 *
 * protectRoute verifies the JWT.
 * allowRoles verifies that the authenticated user is an ADMIN.
 */
router.post(
  "/",
  protectRoute,
  allowRoles("ADMIN"),
  createRoom,
);

router.patch(
  "/:id",
  protectRoute,
  allowRoles("ADMIN"),
  updateRoom,
);

router.delete(
  "/:id",
  protectRoute,
  allowRoles("ADMIN"),
  deleteRoom,
);

/*
 * Public room-image gallery.
 */
router.get(
  "/:id/images",
  getRoomImages,
);

/*
 * Administrator image upload.
 *
 * "images" is the multipart/form-data field name.
 *
 * Maximum:
 * 10 images in one request.
 */
router.post(
  "/:id/images",
  protectRoute,
  allowRoles("ADMIN"),
  uploadRoomImagesMiddleware.array(
    "images",
    10,
  ),
  uploadRoomImages,
);

/*
 * Delete one room image.
 */
router.delete(
  "/:id/images/:imageId",
  protectRoute,
  allowRoles("ADMIN"),
  deleteRoomImage,
);

/*
 * Select the room's cover image.
 */
router.patch(
  "/:id/images/:imageId/primary",
  protectRoute,
  allowRoles("ADMIN"),
  setPrimaryRoomImage,
);

export default router;