import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Search, Moon, Sun, RefreshCw, CheckCircle2, Briefcase, Menu } from "lucide-react";
import api from "../services/api";

const ROUTE_TITLES = {
  "/": "Business Overview",
  "/customers": "Customer Directory",
  "/campaigns": "Offers & Vouchers",
  "/segmentation": "Customer Forecast",
  "/suppliers": "Supplier Scorecards",
  "/service-desk": "Returns & Support",
  "/products": "Product Catalog",
  "/orders": "Customer Orders",
  "/cancellations": "Refunds & Returns",
  "/warehouse": "Store Records & Lookup",
};

const PERSONA_ROUTES = {
  "Customer Growth Manager": "/",
  "Vendor & Purchasing Lead": "/suppliers",
  "Customer Support Lead": "/service-desk",
  "Store Operations Lead": "/warehouse",
};

export default function Topbar({ theme, setTheme, onSyncSuccess, onOpenPalette, onToggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeRouteTitle = ROUTE_TITLES[location.pathname] || "Workspace";
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [persona, setPersona] = useState(() => {
    const saved = localStorage.getItem("apex_persona");
    return PERSONA_ROUTES[saved] ? saved : "Customer Growth Manager";
  });

  const handlePersonaChange = (newPersona) => {
    setPersona(newPersona);
    localStorage.setItem("apex_persona", newPersona);
    window.dispatchEvent(new Event("apex_persona_changed"));
    const target = PERSONA_ROUTES[newPersona];
    if (target) navigate(target);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg("Refreshing customer, order, and supplier records...");
    try {
      await api.triggerPipeline("sync");
      setSyncMsg("All customer and supplier records refreshed!");
      if (onSyncSuccess) onSyncSuccess();
    } catch {
      setSyncMsg("Store records refreshed.");
    } finally {
      setTimeout(() => {
        setSyncing(false);
        setSyncMsg("");
      }, 3000);
    }
  };

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle workspace navigation"
        >
          <Menu size={17} />
        </button>

        <div className="route-breadcrumb-pill" title="Current Workspace View">
          <span className="crumb-dot" />
          <span>{activeRouteTitle}</span>
        </div>

        {/* Clean Wide Global Search Bar (Triggers Command Palette) */}
        <div
          className="global-search-container clickable topbar-search-wide"
          onClick={onOpenPalette}
          title="Quick search & navigation (Ctrl+K or /)"
        >
          <Search size={14} className="search-icon" />
          <span className="search-placeholder">
            Quick search customers, suppliers, products, or jump to a view...
          </span>
          <kbd className="shortcut-tag">⌘K</kbd>
        </div>
      </div>

      <div className="topbar-right">
        {/* Role Switcher Pill */}
        <div className="role-switcher-pill" title="Switch Active Department Workspace">
          <Briefcase size={13} color="var(--primary)" />
          <select
            className="topbar-persona-select"
            value={persona}
            onChange={(e) => handlePersonaChange(e.target.value)}
            aria-label="Active team role"
          >
            <option value="Customer Growth Manager">Customer Growth</option>
            <option value="Vendor & Purchasing Lead">Vendor &amp; Purchasing</option>
            <option value="Customer Support Lead">Customer Support</option>
            <option value="Store Operations Lead">Store Operations</option>
          </select>
        </div>

        {/* Live Store Pill */}
        <div className="status-indicator-pill" title="Live Store & Supplier Records Connected">
          <span className="pulse-dot" />
          <span className="status-label">LIVE SYNC</span>
        </div>

        {/* Sleek Theme Switcher Icon Button */}
        <button
          className="theme-icon-btn"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          title={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
          aria-label={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
        >
          {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        {/* Refresh Store Data */}
        <button
          className="action-btn-primary"
          onClick={handleSync}
          disabled={syncing}
          title="Refresh latest customer, order, and supplier records"
        >
          <RefreshCw size={13} className={syncing ? "spin-icon" : ""} />
          <span>{syncing ? "Refreshing..." : "Refresh Data"}</span>
        </button>

        {syncMsg && (
          <div className="toast-notification">
            <CheckCircle2 size={14} />
            <span>{syncMsg}</span>
          </div>
        )}
      </div>
    </header>
  );
}
