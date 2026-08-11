import { useNavigate } from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./CustomerDashboard.css";

/*
 * CustomerDashboard is the first page shown after a customer
 * successfully logs in.
 *
 * It provides:
 * - A personalised welcome message
 * - Quick hotel-service summaries
 * - Shortcuts to rooms and bookings
 */
function CustomerDashboard() {
  const navigate = useNavigate();

  const { user } = useAuth();

  /*
   * Display the customer's first name when available.
   */
  const customerName = user?.firstName || "Guest";

  return (
    <section className="customer-dashboard">
      {/*
       * Main welcome banner.
       */}
      <div className="dashboard-welcome-card">
        <div className="dashboard-welcome-content">
          <p className="dashboard-eyebrow">
            Customer portal
          </p>

          <h1>Welcome back, {customerName}</h1>

          <p className="dashboard-welcome-text">
            Browse hotel rooms, create bookings and manage your stay
            from one convenient place.
          </p>

          <div className="dashboard-welcome-actions">
            <button
              className="dashboard-primary-button"
              type="button"
              onClick={() => navigate("/rooms")}
            >
              Browse rooms
            </button>

            <button
              className="dashboard-secondary-button"
              type="button"
              onClick={() => navigate("/my-bookings")}
            >
              View my bookings
            </button>
          </div>
        </div>

        <div
          className="dashboard-welcome-illustration"
          aria-hidden="true"
        >
          <div className="hotel-illustration-building">
            <div className="hotel-illustration-roof" />

            <div className="hotel-illustration-windows">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="hotel-illustration-door" />
          </div>
        </div>
      </div>

      {/*
       * Dashboard summary cards.
       *
       * These currently describe the available customer features.
       * Later, they can display live booking statistics from the API.
       */}
      <div className="dashboard-summary-grid">
        <article className="dashboard-summary-card">
          <div className="summary-card-icon">
            R
          </div>

          <div>
            <p>Available rooms</p>
            <h2>Find your stay</h2>

            <span>
              Browse rooms by price, capacity and availability.
            </span>
          </div>
        </article>

        <article className="dashboard-summary-card">
          <div className="summary-card-icon">
            B
          </div>

          <div>
            <p>Your bookings</p>
            <h2>Manage bookings</h2>

            <span>
              Review upcoming, completed and cancelled bookings.
            </span>
          </div>
        </article>

        <article className="dashboard-summary-card">
          <div className="summary-card-icon">
            P
          </div>

          <div>
            <p>Customer profile</p>
            <h2>Account details</h2>

            <span>
              View and manage your personal account information.
            </span>
          </div>
        </article>
      </div>

      {/*
       * Quick-action section.
       */}
      <div className="dashboard-lower-grid">
        <section className="dashboard-quick-actions">
          <div className="dashboard-section-heading">
            <div>
              <p>Shortcuts</p>
              <h2>Quick actions</h2>
            </div>
          </div>

          <div className="quick-action-list">
            <button
              type="button"
              onClick={() => navigate("/rooms")}
            >
              <span className="quick-action-icon">01</span>

              <span className="quick-action-text">
                <strong>Book a room</strong>
                <small>
                  Find an available room for your next stay.
                </small>
              </span>

              <span className="quick-action-arrow">
                →
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/my-bookings")}
            >
              <span className="quick-action-icon">02</span>

              <span className="quick-action-text">
                <strong>Review bookings</strong>
                <small>
                  Check booking dates, status and room details.
                </small>
              </span>

              <span className="quick-action-arrow">
                →
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/profile")}
            >
              <span className="quick-action-icon">03</span>

              <span className="quick-action-text">
                <strong>Open profile</strong>
                <small>
                  Review your customer account information.
                </small>
              </span>

              <span className="quick-action-arrow">
                →
              </span>
            </button>
          </div>
        </section>

        <aside className="dashboard-stay-card">
          <p className="dashboard-stay-label">
            Plan your stay
          </p>

          <h2>Comfort, convenience and easy booking</h2>

          <p>
            Choose a room, select your dates and send your booking
            request directly from the customer portal.
          </p>

          <button
            type="button"
            onClick={() => navigate("/rooms")}
          >
            Explore rooms
          </button>
        </aside>
      </div>
    </section>
  );
}

export default CustomerDashboard;