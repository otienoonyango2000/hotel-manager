import multer from "multer";
import path from "path";

/*
 * Configure where uploaded room images are stored
 * and how their filenames are generated.
 */
const storage = multer.diskStorage({
  /*
   * All uploaded room images are stored inside:
   * server/uploads/rooms
   */
  destination(req, file, callback) {
    callback(null, "uploads/rooms");
  },

  /*
   * Generate a unique filename so different uploads
   * do not overwrite one another.
   *
   * Example:
   * room-1723456789-123456789.jpg
   */
  filename(req, file, callback) {
    const uniqueSuffix =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    const extension = path.extname(file.originalname);

    callback(
      null,
      `room-${uniqueSuffix}${extension}`,
    );
  },
});

/*
 * Allow only common image file types.
 */
function imageFileFilter(req, file, callback) {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedMimeTypes.includes(file.mimetype)) {
    const error = new Error(
      "Only JPG, PNG and WEBP images are allowed.",
    );

    error.statusCode = 400;

    return callback(error);
  }

  callback(null, true);
}

/*
 * Configure Multer.
 *
 * Maximum image size:
 * 5 MB per file.
 */
const uploadRoomImages = multer({
  storage,
  fileFilter: imageFileFilter,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export default uploadRoomImages;