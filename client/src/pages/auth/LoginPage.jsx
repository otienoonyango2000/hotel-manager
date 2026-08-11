import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./LoginPage.css";

/*
 * LoginPage allows an existing customer or administrator
 * to authenticate using an email address and password.
 */
function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    login,
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  /*
   * Store the values entered into the login form.
   */
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  /*
   * submitting disables the button while the request is running.
   */
  const [submitting, setSubmitting] = useState(false);

  /*
   * Stores authentication errors returned by the backend.
   */
  const [error, setError] = useState("");

  /*
   * Update the matching form field whenever the user types.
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
   * Send the login details to AuthContext.
   *
   * AuthContext calls the backend, saves the JWT and stores
   * the authenticated user's information.
   */
  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const loggedInUser = await login(formData);

      /*
       * Return the customer to the protected page they originally
       * tried to open.
       */
      const requestedPage = location.state?.from?.pathname;

      if (requestedPage) {
        navigate(requestedPage, { replace: true });
      } else if (loggedInUser.role === "ADMIN") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to log in. Please check your details.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /*
   * Prevent authenticated users from reopening the login page.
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
    <main className="login-page">
      <section className="login-visual-panel">
        <div className="login-brand">
          <div className="login-brand-icon">HM</div>

          <div>
            <h2>Hotel Manager</h2>
            <p>Tsavo Hotel</p>
          </div>
        </div>

        <div className="login-visual-content">
          <p className="login-eyebrow">
            Hotel management platform
          </p>

          <h1>
            Your comfortable stay begins here.
          </h1>

          <p>
            Book rooms, manage reservations and access hotel
            services from one secure customer portal.
          </p>

          <div className="login-feature-list">
            <div>
              <span>01</span>
              <p>Browse available hotel rooms</p>
            </div>

            <div>
              <span>02</span>
              <p>Create and review reservations</p>
            </div>

            <div>
              <span>03</span>
              <p>Manage your profile and services</p>
            </div>
          </div>
        </div>

        <p className="login-copyright">
          © 2026 Tsavo Hotel Management System
        </p>
      </section>

      <section className="login-form-panel">
        <div className="login-form-container">
          <div className="login-mobile-brand">
            <div className="login-brand-icon">HM</div>
            <strong>Hotel Manager</strong>
          </div>

          <div className="login-heading">
            <p>Welcome back</p>
            <h2>Sign in to your account</h2>

            <span>
              Enter your account details to continue.
            </span>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <strong>Login unsuccessful</strong>
              <span>{error}</span>
            </div>
          )}

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >
            <label htmlFor="loginEmail">
              Email address

              <input
                id="loginEmail"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="george@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label htmlFor="loginPassword">
              Password

              <input
                id="loginPassword"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </label>

            <button
              className="login-submit-button"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Signing in..."
                : "Sign in"}
            </button>
          </form>

          <p className="login-register-link">
            Do not have an account?{" "}
            <Link to="/register">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;