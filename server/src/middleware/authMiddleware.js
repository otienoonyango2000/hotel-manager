import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

/*
 * Protect routes that require a logged-in user.
 *
 * The frontend must send a header in this format:
 * Authorization: Bearer TOKEN_VALUE
 */
export async function protectRoute(req, res, next) {
  try {
    const authorizationHeader = req.headers.authorization;

    /*
     * Reject requests that do not contain a Bearer token.
     */
    if (
      !authorizationHeader ||
      !authorizationHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    /*
     * Remove the word "Bearer" and keep only the token.
     */
    const token = authorizationHeader.split(" ")[1];

    /*
     * Verify that the token was created using our JWT secret
     * and has not expired.
     */
    const decodedToken = jwt.verify(
      token,
      process.env.JWT_SECRET,
    );

    /*
     * Confirm that the user still exists and is active.
     */
    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "The account linked to this token is unavailable.",
      });
    }

    /*
     * Attach the authenticated user to the request.
     *
     * Controllers executed after this middleware can access req.user.
     */
    req.user = user;

    next();
  } catch (error) {
    /*
     * jsonwebtoken throws an error when the token is invalid or expired.
     */
    return res.status(401).json({
      success: false,
      message: "The authentication token is invalid or expired.",
    });
  }
}

/*
 * Restrict a route to selected roles.
 *
 * Example:
 * allowRoles("ADMIN", "RECEPTIONIST")
 */
export function allowRoles(...allowedRoles) {
  return function roleAuthorizationMiddleware(
    req,
    res,
    next,
  ) {
    /*
     * The user must first pass protectRoute.
     */
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    /*
     * Check whether the user's role is in the list of
     * roles permitted to access this endpoint.
     */
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to perform this action.",
      });
    }

    next();
  };
}