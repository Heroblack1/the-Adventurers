import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  MapPin,
  Users,
  CreditCard,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Compass,
  CalendarDays,
  Plus,
  XCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import "./Admin.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8787";

function Admin() {
  const [token, setToken] = useState(
    sessionStorage.getItem("adminToken") || "",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [adventures, setAdventures] = useState([]);
  const [travellers, setTravellers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showAdventureForm, setShowAdventureForm] = useState(false);
  const [editingAdventureId, setEditingAdventureId] = useState(null);
  const [deletingAdventureId, setDeletingAdventureId] = useState(null);
  const [savingAdventure, setSavingAdventure] = useState(false);
  const [adventureMessage, setAdventureMessage] = useState("");
  const [adventureFormError, setAdventureFormError] = useState("");
  const [adventureForm, setAdventureForm] = useState({
    title: "",
    destination: "",
    description: "",
    departureAt: "",
    price: "",
    capacity: "",
    photos: "",
    status: "draft",
    featured: false,
    bookingOpen: false,
  });

  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (response.status === 401) {
      logout();
      throw new Error("Your session expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }

  async function login(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      sessionStorage.setItem("adminToken", data.token);
      setToken(data.token);
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("adminToken");
    setToken("");
    setDashboard(null);
    setAdventures([]);
    setTravellers([]);
    setPayments([]);
  }

  function updateAdventureField(event) {
    const { name, value, type, checked } = event.target;
    setAdventureForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveAdventure(event) {
    event.preventDefault();
    setSavingAdventure(true);
    setAdventureFormError("");
    setAdventureMessage("");

    try {
      const photoUrls = adventureForm.photos
        .split(/[\n,]+/)
        .map((url) => url.trim())
        .filter(Boolean);

      for (const url of photoUrls) {
        if (!/^https:\/\//i.test(url)) {
          throw new Error("Every photo URL must start with https://");
        }
      }

      const departureDate = new Date(adventureForm.departureAt);
      if (Number.isNaN(departureDate.getTime())) {
        throw new Error("Please enter a valid departure date and time.");
      }

      const payload = {
        title: adventureForm.title.trim(),
        destination: adventureForm.destination.trim(),
        description: adventureForm.description.trim(),
        departureAt: departureDate.toISOString(),
        price: Number(adventureForm.price),
        capacity: Number(adventureForm.capacity),
        photos: photoUrls,
        status: adventureForm.status,
        featured:
          adventureForm.status === "published" && adventureForm.featured,
        bookingOpen:
          adventureForm.status === "published" && adventureForm.bookingOpen,
      };

      await apiRequest(
        editingAdventureId
          ? `/api/admin/adventures/${editingAdventureId}`
          : "/api/admin/adventures",
        {
          method: editingAdventureId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      setAdventureForm({
        title: "",
        destination: "",
        description: "",
        departureAt: "",
        price: "",
        capacity: "",
        photos: "",
        status: "draft",
        featured: false,
        bookingOpen: false,
      });
      setShowAdventureForm(false);
      setEditingAdventureId(null);
      setAdventureMessage(
        editingAdventureId
          ? "Adventure updated successfully."
          : "Adventure created successfully.",
      );
      await loadData();
    } catch (err) {
      setAdventureFormError(err.message || "Could not save adventure.");
    } finally {
      setSavingAdventure(false);
    }
  }

  function startEditingAdventure(adventure) {
    const departure = new Date(adventure.departureAt);
    const localDeparture = new Date(
      departure.getTime() - departure.getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);

    setAdventureForm({
      title: adventure.title || "",
      destination: adventure.destination || "",
      description: adventure.description || "",
      departureAt: localDeparture,
      price: String(adventure.price ?? ""),
      capacity: String(adventure.capacity ?? ""),
      photos: (adventure.photos || []).join("\n"),
      status: adventure.status || "draft",
      featured: Boolean(adventure.featured),
      bookingOpen: Boolean(adventure.bookingOpen),
    });
    setEditingAdventureId(adventure._id);
    setShowAdventureForm(true);
    setAdventureFormError("");
    setAdventureMessage("");
    setActiveTab("adventures");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteAdventure(adventure) {
    const confirmed = window.confirm(
      `Delete "${adventure.title || adventure.destination}"? This cannot be undone. Adventures with bookings or payments should be retained.`,
    );
    if (!confirmed) return;

    setDeletingAdventureId(adventure._id);
    setAdventureMessage("");
    setAdventureFormError("");
    try {
      const result = await apiRequest(
        `/api/admin/adventures/${adventure._id}`,
        {
          method: "DELETE",
        },
      );
      setAdventureMessage(result.message || "Adventure deleted successfully.");
      await loadData();
    } catch (err) {
      setAdventureFormError(err.message || "Could not delete adventure.");
    } finally {
      setDeletingAdventureId(null);
    }
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [overview, adventureData, travellerData, paymentData] =
        await Promise.all([
          apiRequest("/api/admin/dashboard"),
          apiRequest("/api/admin/adventures"),
          apiRequest("/api/admin/paid-travellers"),
          apiRequest("/api/admin/payments"),
        ]);

      setDashboard(overview.dashboard);
      setAdventures(adventureData.adventures || []);
      setTravellers(travellerData.travellers || []);
      setPayments(paymentData.payments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadData();
    }
    // Load when the authentication token changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function formatMoney(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(amount || 0);
  }

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function exportTravellers() {
    if (!travellers.length) return;

    const headings = [
      "Full Name",
      "Email",
      "Phone",
      "Booking Status",
      "Payment Reference",
    ];

    const rows = travellers.map((person) => [
      person.fullName || "",
      person.email || "",
      person.phone || "",
      person.bookingStatus || "",
      person.payment?.reference || "",
    ]);

    const csv = [headings, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "adventurers-club-paid-travellers.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "adventures", label: "Adventures", icon: MapPin },
    { id: "travellers", label: "Paid Travellers", icon: Users },
    { id: "payments", label: "Payments", icon: CreditCard },
  ];

  if (!token) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <div className="admin-brand-icon">
            <Compass size={30} />
          </div>

          <p className="admin-eyebrow">THE ADVENTURERS CLUB</p>
          <h1>Welcome back.</h1>
          <p className="admin-login-description">
            Sign in to manage adventures, bookings and travellers.
          </p>

          <form onSubmit={login}>
            <label>Email address</label>
            <input
              type="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <p className="admin-error">{error}</p>}

            <button
              type="submit"
              className="admin-primary-button"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in to dashboard"}
            </button>
          </form>

          <p className="admin-login-footer">Discover. Explore. Experience.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-icon">
            <Compass size={25} />
          </div>
          <div>
            <strong>ADVENTURERS</strong>
            <span>CLUB ADMIN</span>
          </div>
          <button
            className="admin-mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <p className="admin-nav-heading">WORKSPACE</p>

        <nav className="admin-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={activeTab === item.id ? "active" : ""}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenu(false);
                }}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-user">
            <div className="admin-avatar">
              {email.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="admin-user-details">
              <strong>Administrator</strong>
              <span>{email || "Admin account"}</span>
            </div>
          </div>

          <button className="admin-logout" onClick={logout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <div className="admin-overlay" onClick={() => setMobileMenu(false)} />
      )}

      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-menu-toggle"
            onClick={() => setMobileMenu(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div>
            <span>THE ADVENTURERS CLUB</span>
            <p>Management dashboard</p>
          </div>

          <button
            className="admin-refresh"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        <div className="admin-content">
          {error && <div className="admin-alert">{error}</div>}

          {loading && !dashboard ? (
            <div className="admin-loading">Loading your dashboard...</div>
          ) : (
            <>
              {activeTab === "overview" && (
                <>
                  <div className="admin-page-heading">
                    <div>
                      <p className="admin-eyebrow">OVERVIEW</p>
                      <h1>Your adventures at a glance.</h1>
                      <p>Here's what's happening with your travel community.</p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon">
                        <Users size={21} />
                      </div>
                      <span>Total bookings</span>
                      <strong>{dashboard?.totalBookings ?? 0}</strong>
                      <small>All registered bookings</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon">
                        <CreditCard size={21} />
                      </div>
                      <span>Successful payments</span>
                      <strong>{dashboard?.successfulPayments ?? 0}</strong>
                      <small>Verified transactions</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon">
                        <CalendarDays size={21} />
                      </div>
                      <span>Total revenue</span>
                      <strong>{formatMoney(dashboard?.totalRevenue)}</strong>
                      <small>From verified payments</small>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon">
                        <MapPin size={21} />
                      </div>
                      <span>Adventures</span>
                      <strong>{adventures.length}</strong>
                      <small>Saved in your database</small>
                    </div>
                  </div>

                  <section className="admin-panel">
                    <div className="admin-panel-heading">
                      <div>
                        <h2>Featured upcoming adventure</h2>
                        <p>Your currently published featured trip.</p>
                      </div>
                    </div>

                    {dashboard?.upcomingAdventure ? (
                      <div className="admin-featured-adventure">
                        <div className="admin-featured-icon">
                          <Compass size={30} />
                        </div>
                        <div>
                          <h3>
                            {dashboard.upcomingAdventure.title ||
                              dashboard.upcomingAdventure.destination}
                          </h3>
                          <p>{dashboard.upcomingAdventure.destination}</p>
                          <span>
                            Departure:{" "}
                            {formatDate(
                              dashboard.upcomingAdventure.departureAt,
                            )}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-empty-state">
                        <Compass size={34} />
                        <h3>No featured adventure yet</h3>
                        <p>
                          Publish and feature an upcoming adventure to display
                          it here.
                        </p>
                        <button onClick={() => setActiveTab("adventures")}>
                          View adventures
                        </button>
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === "adventures" && (
                <section className="admin-panel">
                  <div className="admin-panel-heading admin-adventures-heading">
                    <div>
                      <p className="admin-eyebrow">TRIP MANAGEMENT</p>
                      <h1>Adventures</h1>
                      <p>Manage your destinations and upcoming trips.</p>
                    </div>
                    <button
                      type="button"
                      className="admin-create-button"
                      onClick={() => {
                        if (showAdventureForm) {
                          setShowAdventureForm(false);
                          setEditingAdventureId(null);
                        } else {
                          setAdventureForm({
                            title: "",
                            destination: "",
                            description: "",
                            departureAt: "",
                            price: "",
                            capacity: "",
                            photos: "",
                            status: "draft",
                            featured: false,
                            bookingOpen: false,
                          });
                          setEditingAdventureId(null);
                          setShowAdventureForm(true);
                        }
                        setAdventureFormError("");
                        setAdventureMessage("");
                      }}
                    >
                      {showAdventureForm ? (
                        <XCircle size={17} />
                      ) : (
                        <Plus size={17} />
                      )}
                      {showAdventureForm ? "Close form" : "Create adventure"}
                    </button>
                  </div>

                  {adventureMessage && (
                    <div className="admin-success-message">
                      {adventureMessage}
                    </div>
                  )}

                  {showAdventureForm && (
                    <form
                      className="admin-adventure-form"
                      onSubmit={saveAdventure}
                    >
                      <div className="admin-form-intro">
                        <h2>
                          {editingAdventureId
                            ? "Edit adventure"
                            : "New adventure"}
                        </h2>
                        <p>
                          Enter the trip details. You can save it as a draft
                          before publishing.
                        </p>
                      </div>

                      {adventureFormError && (
                        <div className="admin-alert">{adventureFormError}</div>
                      )}

                      <div className="admin-form-grid">
                        <label className="admin-form-field">
                          Adventure title *
                          <input
                            name="title"
                            value={adventureForm.title}
                            onChange={updateAdventureField}
                            placeholder="e.g. Olumirin Waterfalls Adventure"
                            required
                            maxLength={120}
                          />
                        </label>
                        <label className="admin-form-field">
                          Destination *
                          <input
                            name="destination"
                            value={adventureForm.destination}
                            onChange={updateAdventureField}
                            placeholder="e.g. Erin Ijesha, Osun State"
                            required
                            maxLength={160}
                          />
                        </label>
                        <label className="admin-form-field admin-form-full">
                          Description *
                          <textarea
                            name="description"
                            value={adventureForm.description}
                            onChange={updateAdventureField}
                            placeholder="Describe the experience, highlights and what travellers should expect..."
                            rows={5}
                            required
                            maxLength={5000}
                          />
                        </label>
                        <label className="admin-form-field">
                          Departure date and time *
                          <input
                            type="datetime-local"
                            name="departureAt"
                            value={adventureForm.departureAt}
                            onChange={updateAdventureField}
                            required
                          />
                        </label>
                        <label className="admin-form-field">
                          Price per person (₦) *
                          <input
                            type="number"
                            name="price"
                            value={adventureForm.price}
                            onChange={updateAdventureField}
                            placeholder="45000"
                            min="0"
                            step="1"
                            required
                          />
                        </label>
                        <label className="admin-form-field">
                          Traveller capacity *
                          <input
                            type="number"
                            name="capacity"
                            value={adventureForm.capacity}
                            onChange={updateAdventureField}
                            placeholder="30"
                            min="1"
                            step="1"
                            required
                          />
                        </label>
                        <label className="admin-form-field admin-form-full">
                          Photo URLs
                          <textarea
                            name="photos"
                            value={adventureForm.photos}
                            onChange={updateAdventureField}
                            placeholder="Paste HTTPS image URLs, one per line (or separated by commas)."
                            rows={3}
                          />
                          <small>
                            Use direct image URLs beginning with https://. You
                            can leave this blank and add photos later.
                          </small>
                        </label>
                        <label className="admin-form-field">
                          Publication status
                          <select
                            name="status"
                            value={adventureForm.status}
                            onChange={updateAdventureField}
                          >
                            <option value="draft">Save as draft</option>
                            <option value="published">Published</option>
                          </select>
                        </label>
                      </div>

                      <div className="admin-form-options">
                        <label className="admin-check-option">
                          <input
                            type="checkbox"
                            name="featured"
                            checked={adventureForm.featured}
                            onChange={updateAdventureField}
                            disabled={adventureForm.status !== "published"}
                          />
                          <span>
                            <strong>Feature this adventure</strong>
                            <small>
                              Display it as the club's current featured trip.
                              Only one published adventure can be featured.
                            </small>
                          </span>
                        </label>
                        <label className="admin-check-option">
                          <input
                            type="checkbox"
                            name="bookingOpen"
                            checked={adventureForm.bookingOpen}
                            onChange={updateAdventureField}
                            disabled={adventureForm.status !== "published"}
                          />
                          <span>
                            <strong>Open bookings</strong>
                            <small>
                              Allow customers to begin booking this adventure.
                            </small>
                          </span>
                        </label>
                      </div>

                      {adventureForm.status === "draft" &&
                        (adventureForm.featured ||
                          adventureForm.bookingOpen) && (
                          <p className="admin-form-note">
                            Feature and booking options become available when
                            the adventure is published.
                          </p>
                        )}

                      <div className="admin-form-actions">
                        <button
                          type="button"
                          className="admin-cancel-button"
                          onClick={() => {
                            setShowAdventureForm(false);
                            setEditingAdventureId(null);
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="admin-create-button"
                          disabled={savingAdventure}
                        >
                          {savingAdventure
                            ? "Saving..."
                            : editingAdventureId
                              ? "Update adventure"
                              : "Save adventure"}
                        </button>
                      </div>
                    </form>
                  )}

                  {adventures.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Adventure</th>
                            <th>Departure</th>
                            <th>Price</th>
                            <th>Capacity</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {adventures.map((adventure) => (
                            <tr key={adventure._id}>
                              <td>
                                <strong>{adventure.title}</strong>
                                <small>{adventure.destination}</small>
                              </td>
                              <td>{formatDate(adventure.departureAt)}</td>
                              <td>{formatMoney(adventure.price)}</td>
                              <td>{adventure.capacity}</td>
                              <td>
                                <span
                                  className={`admin-status ${adventure.status}`}
                                >
                                  {adventure.status}
                                </span>
                              </td>
                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    type="button"
                                    className="admin-edit-button"
                                    onClick={() =>
                                      startEditingAdventure(adventure)
                                    }
                                    title="Edit adventure"
                                  >
                                    <Pencil size={15} /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="admin-delete-button"
                                    onClick={() => deleteAdventure(adventure)}
                                    disabled={
                                      deletingAdventureId === adventure._id
                                    }
                                    title="Delete adventure"
                                  >
                                    <Trash2 size={15} />
                                    {deletingAdventureId === adventure._id
                                      ? "Deleting..."
                                      : "Delete"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="admin-empty-state">
                      <MapPin size={34} />
                      <h3>No adventures found</h3>
                      <p>Your saved adventures will appear here.</p>
                    </div>
                  )}
                </section>
              )}

              {activeTab === "travellers" && (
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <p className="admin-eyebrow">CUSTOMER MANAGEMENT</p>
                      <h1>Paid travellers</h1>
                      <p>Only travellers with verified payments appear here.</p>
                    </div>

                    <button
                      className="admin-export-button"
                      onClick={exportTravellers}
                      disabled={!travellers.length}
                    >
                      Export CSV
                    </button>
                  </div>

                  {travellers.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Traveller</th>
                            <th>Phone</th>
                            <th>Booking</th>
                            <th>Payment reference</th>
                          </tr>
                        </thead>
                        <tbody>
                          {travellers.map((person) => (
                            <tr key={person._id}>
                              <td>
                                <strong>
                                  {person.fullName || "Unnamed traveller"}
                                </strong>
                                <small>{person.email}</small>
                              </td>
                              <td>{person.phone || "—"}</td>
                              <td>{person.bookingStatus || "—"}</td>
                              <td>{person.payment?.reference || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="admin-empty-state">
                      <Users size={34} />
                      <h3>No paid travellers yet</h3>
                      <p>
                        Travellers will appear here after their payments have
                        been verified.
                      </p>
                    </div>
                  )}
                </section>
              )}

              {activeTab === "payments" && (
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <p className="admin-eyebrow">TRANSACTIONS</p>
                      <h1>Payments</h1>
                      <p>Review your verified payment records.</p>
                    </div>
                  </div>

                  {payments.length ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Reference</th>
                            <th>Traveller</th>
                            <th>Amount</th>
                            <th>Date verified</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payments.map((payment) => (
                            <tr key={payment._id}>
                              <td>{payment.reference || "—"}</td>
                              <td>
                                <strong>{payment.fullName || "—"}</strong>
                                <small>{payment.email || ""}</small>
                              </td>
                              <td>{formatMoney(payment.amount)}</td>
                              <td>{formatDate(payment.verifiedAt)}</td>
                              <td>
                                <span className="admin-status verified">
                                  Verified
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="admin-empty-state">
                      <CreditCard size={34} />
                      <h3>No verified payments yet</h3>
                      <p>
                        Verified transactions will appear here once payments are
                        integrated.
                      </p>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Admin;
