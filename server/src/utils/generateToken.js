import jwt from "jsonwebtoken";

/*
 * Generate a JSON Web Token for an authenticated user.
 *
 * The token contains the user's database ID and role.
 * These values allow protected routes to identify the user
 * and determine what the user is permitted to access.
 */
function generateToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
  );
}

export default generateToken;