import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BrainCircuit,
  Megaphone,
  ShoppingBag,
  RotateCcw,
  Sparkles,
  Layers,
  Activity,
  Package,
  Factory,
  Headset,
} from "lucide-react";

const navSections = [
  {
    label: "CUSTOMER PORTAL",
    items: [
      { name: "Business Overview", path: "/", icon: LayoutDashboard, liveDot: true },
      { name: "Customer Directory", path: "/customers", icon: Users },
      { name: "Offers & Vouchers", path: "/campaigns", icon: Megaphone },
      { name: "Customer Forecast", path: "/segmentation", icon: BrainCircuit },
    ],
  },
  {
    label: "VENDORS & ORDERS",
    items: [
      { name: "Supplier Scorecards", path: "/suppliers", icon: Factory },
      { name: "Returns & Support", path: "/service-desk", icon: Headset },
      { name: "Product Catalog", path: "/products", icon: Package },
      { name: "Customer Orders", path: "/orders", icon: ShoppingBag },
    ],
  },
  {
    label: "RETURNS & RECORDS",
    items: [
      { name: "Refunds & Returns", path: "/cancellations", icon: RotateCcw },
      { name: "Store Records & Lookup", path: "/warehouse", icon: Layers },
    ],
  },
];

const PERSONA_META = {
  "Customer Growth Manager": { initials: "CG", dept: "Customer Loyalty & Offers" },
  "Vendor & Purchasing Lead": { initials: "VP", dept: "Supplier & Stock Quality" },
  "Customer Support Lead": { initials: "CS", dept: "Returns & Order Help" },
  "Store Operations Lead": { initials: "SO", dept: "Store Records & History" },
};

export default function Sidebar({ isOpen = false, onClose }) {
  const [persona, setPersona] = useState(() => {
    const saved = localStorage.getItem("apex_persona");
    return PERSONA_META[saved] ? saved : "Customer Growth Manager";
  });

  useEffect(() => {
    const handler = () => {
      const saved = localStorage.getItem("apex_persona");
      setPersona(PERSONA_META[saved] ? saved : "Customer Growth Manager");
    };
    window.addEventListener("apex_persona_changed", handler);
    return () => window.removeEventListener("apex_persona_changed", handler);
  }, []);

  const meta = PERSONA_META[persona] || PERSONA_META["Customer Growth Manager"];

  return (
    <aside className={`app-sidebar ${isOpen ? "mobile-open" : ""}`}>
      {/* Brand Header */}
      <div className="sidebar-brand">
        <div className="brand-icon-box">
          <Sparkles size={17} color="#ffffff" />
        </div>
        <div className="brand-title-group">
          <h2>APEX COMMERCE</h2>
          <span>Customer &amp; Vendor Hub</span>
        </div>
      </div>

      {/* Clean Single-Line Navigation */}
      <div className="sidebar-scroll-body">
        {navSections.map((section) => (
          <div key={section.label} className="sidebar-section-group">
            <div className="sidebar-section-label">{section.label}</div>
            <nav className="sidebar-nav-list">
              {section.items.map(({ name, path, icon: Icon, liveDot }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === "/"}
                  onClick={() => onClose?.()}
                  className={({ isActive }) =>
                    `sidebar-nav-item ${isActive ? "active" : ""}`
                  }
                >
                  <div className="nav-icon-container">
                    <Icon size={15} />
                  </div>
                  <span className="nav-label">{name}</span>
                  {liveDot && <span className="nav-live-dot" title="Live Store Metrics" />}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Store Sync Status Card */}
      <div className="cluster-health-card">
        <div className="cluster-header">
          <Activity size={13} color="var(--success)" />
          <span>Live Store Pulse</span>
        </div>

        <div className="portfolio-stat-rows">
          <div className="portfolio-stat-item">
            <span className="stat-label">Order Sync</span>
            <span className="stat-val" style={{ color: "var(--success)" }}>Active</span>
          </div>
          <div className="portfolio-stat-item">
            <span className="stat-label">Ledgers</span>
            <span className="stat-val">8 Store Views</span>
          </div>
        </div>

        <div className="cluster-meta-row">
          <div className="meta-dot online" />
          <span className="meta-text" style={{ flex: 1 }}>All Records Up to Date</span>
        </div>
      </div>

      {/* Active Workspace Operator */}
      <div className="sidebar-user-card">
        <div className="user-avatar-initials">
          {meta.initials}
        </div>
        <div className="user-details">
          <strong>{persona}</strong>
          <span>{meta.dept}</span>
        </div>
      </div>
    </aside>
  );
}
