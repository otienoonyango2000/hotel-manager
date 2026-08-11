import prisma from "../config/prisma.js";

/*
 * Room statuses accepted by the hotel management system.
 *
 * Keeping the values in one array helps us validate input before
 * sending it to PostgreSQL.
 */
const VALID_ROOM_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "MAINTENANCE",
  "OUT_OF_SERVICE",
];

/*
 * Convert a Prisma Decimal value into a normal JavaScript number.
 *
 * Prisma returns PostgreSQL Decimal fields as Decimal objects.
 * Converting them makes the API response easier for React to use.
 */
function formatRoom(room) {
  return {
    ...room,
    pricePerNight: Number(room.pricePerNight),
  };
}

/*
 * Get all active hotel rooms.
 *
 * Public route:
 * GET /api/rooms
 *
 * Customers will use this endpoint to browse available rooms.
 */
export async function getRooms(req, res, next) {
  try {
    /*
     * Optional query filters.
     *
     * Examples:
     * /api/rooms?status=AVAILABLE
     * /api/rooms?category=DELUXE
     * /api/rooms?capacity=2
     */
    const { status, category, capacity } = req.query;

    const where = {
      isActive: true,
    };

    if (status) {
      const normalizedStatus = status.trim().toUpperCase();

      if (!VALID_ROOM_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid room status.",
        });
      }

      where.status = normalizedStatus;
    }

    if (category) {
      /*
       * Category matching is case-insensitive.
       *
       * DELUXE, Deluxe and deluxe will produce the same results.
       */
      where.category = {
        equals: category.trim(),
        mode: "insensitive",
      };
    }

    if (capacity) {
      const parsedCapacity = Number(capacity);

      if (
        !Number.isInteger(parsedCapacity) ||
        parsedCapacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive whole number.",
        });
      }

      /*
       * Return rooms that can hold at least the requested
       * number of guests.
       */
      where.capacity = {
        gte: parsedCapacity,
      };
    }

    const rooms = await prisma.room.findMany({
      where,
      orderBy: [
        {
          category: "asc",
        },
        {
          roomNumber: "asc",
        },
      ],
    });

    return res.status(200).json({
      success: true,
      count: rooms.length,
      rooms: rooms.map(formatRoom),
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Get one room using its database ID.
 *
 * Public route:
 * GET /api/rooms/:id
 */
export async function getRoomById(req, res, next) {
  try {
    const { id } = req.params;

    const room = await prisma.room.findFirst({
      where: {
        id,
        isActive: true,
      },
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found.",
      });
    }

    return res.status(200).json({
      success: true,
      room: formatRoom(room),
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Create a new hotel room.
 *
 * Admin route:
 * POST /api/rooms
 */
export async function createRoom(req, res, next) {
  try {
    const {
      roomNumber,
      name,
      description,
      pricePerNight,
      capacity,
      category,
      status,
      imageUrl,
    } = req.body;

    /*
     * Validate all required information.
     */
    if (
      !roomNumber ||
      !name ||
      pricePerNight === undefined ||
      capacity === undefined ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Room number, name, price, capacity and category are required.",
      });
    }

    const parsedPrice = Number(pricePerNight);
    const parsedCapacity = Number(capacity);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Price per night must be greater than zero.",
      });
    }

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a positive whole number.",
      });
    }

    const normalizedStatus = status
      ? status.trim().toUpperCase()
      : "AVAILABLE";

    if (!VALID_ROOM_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room status.",
      });
    }

    /*
     * Ensure the room number has not already been used.
     */
    const existingRoom = await prisma.room.findUnique({
      where: {
        roomNumber: roomNumber.trim(),
      },
    });

    if (existingRoom) {
      return res.status(409).json({
        success: false,
        message: "A room with this room number already exists.",
      });
    }

    const room = await prisma.room.create({
      data: {
        roomNumber: roomNumber.trim(),
        name: name.trim(),
        description: description?.trim() || null,
        pricePerNight: parsedPrice,
        capacity: parsedCapacity,
        category: category.trim().toUpperCase(),
        status: normalizedStatus,
        imageUrl: imageUrl?.trim() || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Room created successfully.",
      room: formatRoom(room),
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Update an existing hotel room.
 *
 * Admin route:
 * PATCH /api/rooms/:id
 */
export async function updateRoom(req, res, next) {
  try {
    const { id } = req.params;

    const existingRoom = await prisma.room.findUnique({
      where: {
        id,
      },
    });

    if (!existingRoom) {
      return res.status(404).json({
        success: false,
        message: "Room not found.",
      });
    }

    const {
      roomNumber,
      name,
      description,
      pricePerNight,
      capacity,
      category,
      status,
      imageUrl,
      isActive,
    } = req.body;

    /*
     * The update object only receives fields provided
     * by the administrator.
     */
    const updateData = {};

    if (roomNumber !== undefined) {
      const normalizedRoomNumber = roomNumber.trim();

      if (!normalizedRoomNumber) {
        return res.status(400).json({
          success: false,
          message: "Room number cannot be empty.",
        });
      }

      const roomNumberOwner = await prisma.room.findUnique({
        where: {
          roomNumber: normalizedRoomNumber,
        },
      });

      if (
        roomNumberOwner &&
        roomNumberOwner.id !== existingRoom.id
      ) {
        return res.status(409).json({
          success: false,
          message: "Another room already uses this room number.",
        });
      }

      updateData.roomNumber = normalizedRoomNumber;
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Room name cannot be empty.",
        });
      }

      updateData.name = name.trim();
    }

    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    if (pricePerNight !== undefined) {
      const parsedPrice = Number(pricePerNight);

      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: "Price per night must be greater than zero.",
        });
      }

      updateData.pricePerNight = parsedPrice;
    }

    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);

      if (
        !Number.isInteger(parsedCapacity) ||
        parsedCapacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive whole number.",
        });
      }

      updateData.capacity = parsedCapacity;
    }

    if (category !== undefined) {
      if (!category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Room category cannot be empty.",
        });
      }

      updateData.category = category.trim().toUpperCase();
    }

    if (status !== undefined) {
      const normalizedStatus = status.trim().toUpperCase();

      if (!VALID_ROOM_STATUSES.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid room status.",
        });
      }

      updateData.status = normalizedStatus;
    }

    if (imageUrl !== undefined) {
      updateData.imageUrl = imageUrl?.trim() || null;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be either true or false.",
        });
      }

      updateData.isActive = isActive;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one room field to update.",
      });
    }

    const updatedRoom = await prisma.room.update({
      where: {
        id,
      },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: "Room updated successfully.",
      room: formatRoom(updatedRoom),
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Deactivate a room.
 *
 * Admin route:
 * DELETE /api/rooms/:id
 *
 * This is a soft delete. The room remains in PostgreSQL so
 * historical bookings are not lost.
 */
export async function deleteRoom(req, res, next) {
  try {
    const { id } = req.params;

    const room = await prisma.room.findUnique({
      where: {
        id,
      },
      include: {
        bookings: {
          where: {
            status: {
              in: ["PENDING", "CONFIRMED", "CHECKED_IN"],
            },
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found.",
      });
    }

    if (room.bookings.length > 0) {
      return res.status(409).json({
        success: false,
        message:
          "This room cannot be removed because it has an active booking.",
      });
    }

    await prisma.room.update({
      where: {
        id,
      },
      data: {
        isActive: false,
        status: "OUT_OF_SERVICE",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Room removed successfully.",
    });
  } catch (error) {
    next(error);
  }
}