import React, { Suspense, lazy, useState, useEffect } from "react";
import "./styles.scss";
import { store } from "./shared";

const PolicyApp = lazy(() => import("mfePolicy/PolicyApp"));
const PaymentApp = lazy(() => import("mfePayment/PaymentApp"));

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-icon">⚠️</div>
          <h3>Could not load {this.props.name}</h3>
          <p>Make sure all MFE servers are running on ports 3001 and 3002.</p>
          <p className="error-hint">Run: <code>npm start</code> inside <code>mfe-policy</code> and <code>mfe-payment</code></p>
        </div>
      );
    }
    return this.props.children;
  }
}

const MFELoader = () => (
  <div className="mfe-loading">
    <div className="spinner" />
    <span>Loading module...</span>
  </div>
);

export default function ContainerApp() {
  const [activeNav, setActiveNav] = useState("policies");
  const [user, setUser] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    store.seedData();
    setUser(store.getUser());
  }, []);

  const initials = user?.name?.split(" ").map((n) => n[0]).join("") || "RS";

  return (
    <div className={"container-app" + (collapsed ? " sidebar-collapsed" : "")}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-logo">
              <svg viewBox="0 0 36 36" fill="none">
                <circle cx="18" cy="18" r="18" fill="#7C3AED"/>
                <path d="M18 8 L27 13 L27 22 C27 26.8 23 30.5 18 31.5 C13 30.5 9 26.8 9 22 L9 13 Z" fill="white" opacity="0.95"/>
                <path d="M14 19 L17 22 L22 16" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            {!collapsed && (
              <div className="brand-text">
                <span className="brand-name">NAGP Insure</span>
                <span className="brand-tagline">Protection Portal</span>
              </div>
            )}
          </div>
          <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              {collapsed ? <polyline points="9,18 15,12 9,6"/> : <polyline points="15,18 9,12 15,6"/>}
            </svg>
          </button>
        </div>

        <nav className="sidebar-nav">
          {!collapsed && <div className="nav-section-label">MAIN MENU</div>}

          <button className={"nav-item" + (activeNav === "policies" ? " active" : "")} onClick={() => setActiveNav("policies")} title="My Policies">
            <span className="nav-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </span>
            {!collapsed && <span className="nav-label">My Policies</span>}
          </button>

          <button className={"nav-item" + (activeNav === "payment" ? " active" : "")} onClick={() => setActiveNav("payment")} title="Pay Premium">
            <span className="nav-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                <line x1="1" y1="10" x2="23" y2="10"/>
              </svg>
            </span>
            {!collapsed && <span className="nav-label">Pay Premium</span>}
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            {!collapsed && (
              <div className="user-info">
                <div className="user-name">{user?.name || "Loading..."}</div>
                <div className="user-email">{user?.email || ""}</div>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <div className="page-title">
            {activeNav === "policies" ? "My Policies" : "Pay Premium"}
          </div>
          <div className="topbar-right">
            <div className="member-badge">⭐ Member since {user?.memberSince}</div>
            <div className="topbar-user">
              <div className="topbar-avatar">{initials}</div>
              <span>{user?.name}</span>
            </div>
          </div>
        </div>

        <div className="mfe-container">
          {activeNav === "policies" && (
            <ErrorBoundary name="Policy MFE">
              <Suspense fallback={<MFELoader />}><PolicyApp /></Suspense>
            </ErrorBoundary>
          )}
          {activeNav === "payment" && (
            <ErrorBoundary name="Payment MFE">
              <Suspense fallback={<MFELoader />}><PaymentApp /></Suspense>
            </ErrorBoundary>
          )}
        </div>
      </main>
    </div>
  );
}
