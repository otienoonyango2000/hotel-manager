import { useNavigate } from "react-router";

import { useAuth } from "../../context/AuthContext.jsx";

import "./AdminDashboard.css";

/*
 * AdminDashboard is the main control centre for hotel administrators.
 *
 * It provides quick access to booking, room, customer, inventory
 * and billing management sections.
 */
function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <section className="admin-dashboard">
      <div className="admin-welcome-card">
        <div className="admin-welcome-content">
          <p className="admin-dashboard-eyebrow">
            Administrator portal
          </p>

          <h1>
            Welcome back, {user?.firstName || "Administrator"}
          </h1>

          <p>
            Manage hotel rooms, reservations, customers, inventory
            and billing from one central dashboard.
          </p>

          <div className="admin-welcome-actions">
            <button
              type="button"
              onClick={() =>
                navigate("/admin/bookings")
              }
            >
              Manage bookings
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/admin/rooms")
              }
            >
              Manage rooms
            </button>
          </div>
        </div>

        <div
          className="admin-welcome-visual"
          aria-hidden="true"
        >
          <div className="admin-control-panel">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>

      <section className="admin-statistics-grid">
        <article>
          <div className="admin-stat-icon">B</div>

          <div>
            <p>Reservations</p>
            <h2>Manage bookings</h2>
            <span>
              Confirm, check in, check out and cancel bookings.
            </span>
          </div>
        </article>

        <article>
          <div className="admin-stat-icon">R</div>

          <div>
            <p>Hotel rooms</p>
            <h2>Room management</h2>
            <span>
              Create rooms, update pricing and control availability.
            </span>
          </div>
        </article>

        <article>
          <div className="admin-stat-icon">C</div>

          <div>
            <p>Customers</p>
            <h2>Customer accounts</h2>
            <span>
              Review customers and their booking history.
            </span>
          </div>
        </article>

        <article>
          <div className="admin-stat-icon">I</div>

          <div>
            <p>Inventory</p>
            <h2>Stock management</h2>
            <span>
              Monitor room supplies and future food inventory.
            </span>
          </div>
        </article>
      </section>

      <section className="admin-dashboard-lower-grid">
        <div className="admin-quick-management">
          <div className="admin-section-heading">
            <p>Management tools</p>
            <h2>Quick actions</h2>
          </div>

          <div className="admin-action-list">
            <button
              type="button"
              onClick={() =>
                navigate("/admin/bookings")
              }
            >
              <span className="admin-action-number">
                01
              </span>

              <span>
                <strong>Process reservations</strong>
                <small>
                  Review pending bookings and update guest status.
                </small>
              </span>

              <b>→</b>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/admin/rooms")
              }
            >
              <span className="admin-action-number">
                02
              </span>

              <span>
                <strong>Manage hotel rooms</strong>
                <small>
                  Add rooms, update prices and control availability.
                </small>
              </span>

              <b>→</b>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/admin/customers")
              }
            >
              <span className="admin-action-number">
                03
              </span>

              <span>
                <strong>Review customers</strong>
                <small>
                  Access customer accounts and reservation history.
                </small>
              </span>

              <b>→</b>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/admin/billing")
              }
            >
              <span className="admin-action-number">
                04
              </span>

              <span>
                <strong>Open billing</strong>
                <small>
                  Review charges, invoices and payment records.
                </small>
              </span>

              <b>→</b>
            </button>
          </div>
        </div>

        <aside className="admin-system-card">
          <p>Hotel operations</p>

          <h2>One dashboard for the entire hotel</h2>

          <span>
            As more modules are added, this panel will show live
            occupancy, revenue, food orders and stock alerts.
          </span>

          <button
            type="button"
            onClick={() =>
              navigate("/admin/bookings")
            }
          >
            View active bookings
          </button>
        </aside>
      </section>
    </section>
  );
}

export default AdminDashboard;