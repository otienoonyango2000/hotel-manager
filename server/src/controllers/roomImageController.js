import {
  deleteRoomImageService,
  getRoomImagesService,
  setPrimaryRoomImageService,
  uploadRoomImagesService,
} from "../services/roomImageService.js";

/*
 * Upload images for one room.
 *
 * Admin route:
 * POST /api/rooms/:id/images
 */
export async function uploadRoomImages(
  req,
  res,
  next,
) {
  try {
    const { id } = req.params;

    const images =
      await uploadRoomImagesService({
        roomId: id,
        files: req.files,
      });

    return res.status(201).json({
      success: true,
      message: "Room images uploaded successfully.",
      images,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Return all images for one room.
 *
 * Public route:
 * GET /api/rooms/:id/images
 */
export async function getRoomImages(
  req,
  res,
  next,
) {
  try {
    const { id } = req.params;

    const images =
      await getRoomImagesService(id);

    return res.status(200).json({
      success: true,
      count: images.length,
      images,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Delete one image.
 *
 * Admin route:
 * DELETE /api/rooms/:id/images/:imageId
 */
export async function deleteRoomImage(
  req,
  res,
  next,
) {
  try {
    const {
      id,
      imageId,
    } = req.params;

    await deleteRoomImageService({
      roomId: id,
      imageId,
    });

    return res.status(200).json({
      success: true,
      message: "Room image deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Make one image the primary room image.
 *
 * Admin route:
 * PATCH /api/rooms/:id/images/:imageId/primary
 */
export async function setPrimaryRoomImage(
  req,
  res,
  next,
) {
  try {
    const {
      id,
      imageId,
    } = req.params;

    const image =
      await setPrimaryRoomImageService({
        roomId: id,
        imageId,
      });

    return res.status(200).json({
      success: true,
      message: "Primary room image updated successfully.",
      image,
    });
  } catch (error) {
    next(error);
  }
}