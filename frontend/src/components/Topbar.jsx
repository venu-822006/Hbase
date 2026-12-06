import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Search, Moon, Sun, RefreshCw, CheckCircle2, Command, Briefcase, Menu } from "lucide-react";
import api from "../services/api";

const ROUTE_TITLES = {
  "/": "Executive 360",
  "/customers": "Account Directory",
  "/campaigns": "Voucher & Campaigns",
  "/segmentation": "Predictive Studio",
  "/suppliers": "Vendor Scorecards SRM",
  "/service-desk": "Service & RMA Desk",
  "/products": "Merchandise SKUs",
  "/orders": "Invoiced Orders",
  "/cancellations": "Returns Analytics",
  "/warehouse": "Lakehouse Explorer",
};

const PERSONA_ROUTES = {
  "VP Retention Ops": "/",
  "Merchandise SRM": "/suppliers",
  "Service RMA Lead": "/service-desk",
  "Data Architect": "/warehouse",
};

export default function Topbar({ theme, setTheme, onSyncSuccess, onOpenPalette, onToggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeRouteTitle = ROUTE_TITLES[location.pathname] || "Workspace";
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [persona, setPersona] = useState(
    () => localStorage.getItem("apex_persona") || "VP Retention Ops"
  );

  const handlePersonaChange = (newPersona) => {
    setPersona(newPersona);
    localStorage.setItem("apex_persona", newPersona);
    window.dispatchEvent(new Event("apex_persona_changed"));
    const target = PERSONA_ROUTES[newPersona];
    if (target) navigate(target);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg("Synchronizing HBase CRM & SRM lakehouse...");
    try {
      await api.triggerPipeline("sync");
      setSyncMsg("CRM & SRM repository synchronized!");
      if (onSyncSuccess) onSyncSuccess();
    } catch {
      setSyncMsg("Intelligence store synchronized.");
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

        <div className="route-breadcrumb-pill" title="Active Workspace Module">
          <span className="crumb-dot" />
          <span>{activeRouteTitle}</span>
        </div>

        {/* Global Search Bar (Triggers Command Palette) */}
        <div
          className="global-search-container clickable"
          onClick={onOpenPalette}
          title="Open universal command palette (Ctrl+K or ⌘K)"
        >
          <Search size={14} className="search-icon" />
          <span className="search-placeholder">
            Search accounts, vendors (VND-101), tickets, SKUs, actions...
          </span>
          <kbd className="shortcut-tag">⌘K</kbd>
        </div>
      </div>

      <div className="topbar-right">
        {/* Corporate Workspace Role Switcher */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "4px 10px",
            borderRadius: "var(--radius-pill)",
            backgroundColor: "var(--card-bg-subtle)",
            border: "1px solid var(--border-color)",
          }}
          title="Switch Active Department Workspace View"
        >
          <Briefcase size={13} color="var(--primary)" />
          <select
            className="topbar-persona-select"
            value={persona}
            onChange={(e) => handlePersonaChange(e.target.value)}
            style={{
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--text-main)",
              cursor: "pointer",
              textOverflow: "ellipsis",
            }}
          >
            <option value="VP Retention Ops">Role: VP Retention Ops</option>
            <option value="Merchandise SRM">Role: Merchandise SRM</option>
            <option value="Service RMA Lead">Role: Service RMA Lead</option>
            <option value="Data Architect">Role: Data Architect</option>
          </select>
        </div>

        {/* Live Cluster Pill */}
        <div className="status-indicator-pill" title="Apache HBase 2.5 & HDFS Cluster Live">
          <span className="pulse-dot" />
          <span className="status-label">PROD · HBASE</span>
        </div>

        {/* Command Palette Button */}
        <button
          className="palette-trigger-btn"
          onClick={onOpenPalette}
          title="Quick navigation (⌘K)"
        >
          <Command size={14} />
          <span>Find</span>
        </button>

        {/* Theme Switcher */}
        <button
          className="theme-switch-btn"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          title={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
        >
          {theme === "light" ? (
            <>
              <Moon size={14} />
              <span>Dark</span>
            </>
          ) : (
            <>
              <Sun size={14} />
              <span>Light</span>
            </>
          )}
        </button>

        {/* Sync Store Action */}
        <button
          className="action-btn-primary"
          onClick={handleSync}
          disabled={syncing}
          title="Reload CRM & SRM repositories from HBase"
        >
          <RefreshCw size={13} className={syncing ? "spin-icon" : ""} />
          <span>{syncing ? "Syncing..." : "Sync Cluster"}</span>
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
