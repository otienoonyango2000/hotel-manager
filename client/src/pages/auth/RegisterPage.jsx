import { useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
} from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./RegisterPage.css";

/*
 * Initial values used by the customer-registration form.
 *
 * Keeping the fields in one object makes it easier to update
 * and submit the complete form.
 */
const initialFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

/*
 * RegisterPage allows a new customer to create an account.
 *
 * Public registration always creates a CUSTOMER account.
 * Staff and administrator accounts should be created separately
 * through the administrator portal.
 */
function RegisterPage() {
  const navigate = useNavigate();

  const {
    register,
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  /*
   * Stores all registration-form values.
   */
  const [formData, setFormData] = useState(
    initialFormData,
  );

  /*
   * Stores an error returned by frontend validation
   * or the backend registration API.
   */
  const [error, setError] = useState("");

  /*
   * Prevents the customer from submitting the form repeatedly
   * while registration is being processed.
   */
  const [submitting, setSubmitting] = useState(false);

  /*
   * Updates the field whose input value changed.
   */
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));

    setError("");
  }

  /*
   * Validate and submit the customer-registration form.
   */
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    /*
     * The two password fields must contain the same value.
     */
    if (formData.password !== formData.confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    /*
     * This matches the backend password-length requirement.
     */
    if (formData.password.length < 8) {
      setError(
        "The password must contain at least 8 characters.",
      );
      return;
    }

    try {
      setSubmitting(true);

      /*
       * confirmPassword is used only by the frontend.
       * It is not sent to the backend.
       */
      const createdUser = await register({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      });

      /*
       * Registration logs the new customer in immediately,
       * so the customer is redirected to the dashboard.
       */
      if (createdUser.role === "ADMIN") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to create your account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
   * Prevent a logged-in user from reopening registration.
   */
  if (!loading && isAuthenticated) {
    return (
      <Navigate
        to={
          user?.role === "ADMIN"
            ? "/admin"
            : "/dashboard"
        }
        replace
      />
    );
  }

  return (
    <main className="register-page">
      <section className="register-visual-panel">
        <div className="register-brand">
          <div className="register-brand-icon">
            HM
          </div>

          <div>
            <h2>Hotel Manager</h2>
            <p>Tsavo Hotel</p>
          </div>
        </div>

        <div className="register-visual-content">
          <p className="register-eyebrow">
            Create your customer account
          </p>

          <h1>
            Plan, book and manage your stay easily.
          </h1>

          <p>
            Register once to access available rooms, create
            reservations and manage your hotel services securely.
          </p>

          <div className="register-benefits">
            <article>
              <span>01</span>

              <div>
                <strong>Easy room booking</strong>
                <p>
                  Select a room, choose your dates and submit
                  your reservation.
                </p>
              </div>
            </article>

            <article>
              <span>02</span>

              <div>
                <strong>Booking management</strong>
                <p>
                  Review upcoming, completed and cancelled
                  reservations.
                </p>
              </div>
            </article>

            <article>
              <span>03</span>

              <div>
                <strong>Secure customer access</strong>
                <p>
                  Your account and booking information remain
                  protected.
                </p>
              </div>
            </article>
          </div>
        </div>

        <p className="register-copyright">
          © 2026 Tsavo Hotel Management System
        </p>
      </section>

      <section className="register-form-panel">
        <div className="register-form-container">
          <div className="register-mobile-brand">
            <div className="register-brand-icon">
              HM
            </div>

            <strong>Hotel Manager</strong>
          </div>

          <div className="register-heading">
            <p>Customer registration</p>

            <h2>Create your account</h2>

            <span>
              Enter your information to begin using the hotel
              customer portal.
            </span>
          </div>

          {error && (
            <div className="register-error" role="alert">
              <strong>Registration unsuccessful</strong>
              <span>{error}</span>
            </div>
          )}

          <form
            className="register-form"
            onSubmit={handleSubmit}
          >
            <div className="register-form-row">
              <label htmlFor="firstName">
                First name

                <input
                  id="firstName"
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="George"
                  autoComplete="given-name"
                  required
                />
              </label>

              <label htmlFor="lastName">
                Last name

                <input
                  id="lastName"
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Otieno"
                  autoComplete="family-name"
                  required
                />
              </label>
            </div>

            <label htmlFor="registerEmail">
              Email address

              <input
                id="registerEmail"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="george@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label htmlFor="registerPhone">
              Phone number
              <span className="register-optional">
                Optional
              </span>

              <input
                id="registerPhone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="0712345678"
                autoComplete="tel"
              />
            </label>

            <div className="register-form-row">
              <label htmlFor="registerPassword">
                Password

                <input
                  id="registerPassword"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength="8"
                  required
                />
              </label>

              <label htmlFor="confirmPassword">
                Confirm password

                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  minLength="8"
                  required
                />
              </label>
            </div>

            <button
              className="register-submit-button"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Creating account..."
                : "Create account"}
            </button>
          </form>

          <p className="register-login-link">
            Already have an account?{" "}
            <Link to="/login">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default RegisterPage;