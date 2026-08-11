import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";
import generateToken from "../utils/generateToken.js";

/*
 * Register a new customer account.
 *
 * Route:
 * POST /api/auth/register
 */
export async function registerUser(req, res, next) {
  try {
    /*
     * Extract the submitted registration details from req.body.
     */
    const { firstName, lastName, email, phone, password } = req.body;

    /*
     * Validate required fields before accessing the database.
     */
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message:
          "First name, last name, email and password are required.",
      });
    }

    /*
     * Normalize the email so differently capitalized versions
     * are treated as the same address.
     */
    const normalizedEmail = email.trim().toLowerCase();

    /*
     * Check whether another user already uses this email address.
     */
    const existingEmail = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    /*
     * Check whether the submitted phone number is already registered.
     *
     * This check only runs when the customer provides a phone number.
     */
    if (phone) {
      const existingPhone = await prisma.user.findUnique({
        where: {
          phone: phone.trim(),
        },
      });

      if (existingPhone) {
        return res.status(409).json({
          success: false,
          message: "An account with this phone number already exists.",
        });
      }
    }

    /*
     * Require a reasonable minimum password length.
     */
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    /*
     * Hash the password before storing it.
     *
     * The number 12 is the salt-round cost.
     * A higher cost increases security but also uses more processing time.
     */
    const passwordHash = await bcrypt.hash(password, 12);

    /*
     * Create the new account.
     *
     * We do not accept a role from public registration.
     * Prisma therefore applies the default CUSTOMER role.
     */
    const user = await prisma.user.create({
      data: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        phone: phone ? phone.trim() : null,
        passwordHash,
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

    /*
     * Generate a token so the customer is logged in immediately
     * after successful registration.
     */
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

/*
 * Log in an existing user.
 *
 * Route:
 * POST /api/auth/login
 */
export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    /*
     * Both email and password are required for authentication.
     */
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    /*
     * Find the user by email.
     *
     * The password hash is included here because we need it
     * to verify the submitted password.
     */
    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    /*
     * Return one general error message for both an unknown email
     * and an incorrect password.
     *
     * This avoids revealing which email addresses are registered.
     */
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    /*
     * Prevent disabled accounts from logging in.
     */
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account has been deactivated.",
      });
    }

    /*
     * Compare the submitted password with the stored hash.
     */
    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken(user);

    /*
     * Remove passwordHash before returning user information.
     */
    const safeUser = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
}