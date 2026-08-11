import fs from "fs/promises";
import path from "path";

import prisma from "../config/prisma.js";

/*
 * Convert a filesystem filename into the public URL
 * that React can use to display the image.
 */
function createPublicImageUrl(filename) {
  return `/uploads/rooms/${filename}`;
}

/*
 * Upload one or more images for a room.
 */
export async function uploadRoomImagesService({
  roomId,
  files,
}) {
  /*
   * Confirm that the room exists.
   */
  const room = await prisma.room.findUnique({
    where: {
      id: roomId,
    },
  });

  if (!room) {
    const error = new Error("Room not found.");
    error.statusCode = 404;
    throw error;
  }

  if (!files || files.length === 0) {
    const error = new Error(
      "At least one room image is required.",
    );

    error.statusCode = 400;
    throw error;
  }

  /*
   * Check whether this room already has a primary image.
   */
  const existingPrimaryImage =
    await prisma.roomImage.findFirst({
      where: {
        roomId,
        isPrimary: true,
      },
    });

  /*
   * Create the new image records.
   *
   * If the room has no image yet, the first uploaded image
   * automatically becomes the primary image.
   */
  const createdImages = [];

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];

    const image = await prisma.roomImage.create({
      data: {
        roomId,

        imageUrl: createPublicImageUrl(
          file.filename,
        ),

        isPrimary:
          !existingPrimaryImage &&
          index === 0,
      },
    });

    createdImages.push(image);
  }

  return createdImages;
}

/*
 * Return all images belonging to one room.
 */
export async function getRoomImagesService(roomId) {
  return prisma.roomImage.findMany({
    where: {
      roomId,
    },

    orderBy: [
      {
        isPrimary: "desc",
      },

      {
        createdAt: "asc",
      },
    ],
  });
}

/*
 * Delete one room image.
 */
export async function deleteRoomImageService({
  roomId,
  imageId,
}) {
  const image = await prisma.roomImage.findFirst({
    where: {
      id: imageId,
      roomId,
    },
  });

  if (!image) {
    const error = new Error("Room image not found.");
    error.statusCode = 404;
    throw error;
  }

  /*
   * Convert:
   * /uploads/rooms/example.jpg
   *
   * into:
   * uploads/rooms/example.jpg
   */
  const relativeFilePath =
    image.imageUrl.startsWith("/")
      ? image.imageUrl.slice(1)
      : image.imageUrl;

  const absoluteFilePath = path.resolve(
    relativeFilePath,
  );

  /*
   * Delete the database record first.
   */
  await prisma.roomImage.delete({
    where: {
      id: image.id,
    },
  });

  /*
   * Delete the physical file.
   *
   * Ignore ENOENT so the request does not fail if the
   * physical image was already missing.
   */
  try {
    await fs.unlink(absoluteFilePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  /*
   * If the deleted image was primary, choose another image
   * as the room's new primary image.
   */
  if (image.isPrimary) {
    const replacementImage =
      await prisma.roomImage.findFirst({
        where: {
          roomId,
        },

        orderBy: {
          createdAt: "asc",
        },
      });

    if (replacementImage) {
      await prisma.roomImage.update({
        where: {
          id: replacementImage.id,
        },

        data: {
          isPrimary: true,
        },
      });
    }
  }

  return image;
}

/*
 * Set a selected image as the room's primary image.
 */
export async function setPrimaryRoomImageService({
  roomId,
  imageId,
}) {
  const image = await prisma.roomImage.findFirst({
    where: {
      id: imageId,
      roomId,
    },
  });

  if (!image) {
    const error = new Error("Room image not found.");
    error.statusCode = 404;
    throw error;
  }

  /*
   * A transaction ensures that only one image remains primary.
   */
  await prisma.$transaction([
    prisma.roomImage.updateMany({
      where: {
        roomId,
      },

      data: {
        isPrimary: false,
      },
    }),

    prisma.roomImage.update({
      where: {
        id: imageId,
      },

      data: {
        isPrimary: true,
      },
    }),
  ]);

  return prisma.roomImage.findUnique({
    where: {
      id: imageId,
    },
  });
}