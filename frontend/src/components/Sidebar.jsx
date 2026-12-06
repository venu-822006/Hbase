import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BrainCircuit,
  Megaphone,
  ShoppingBag,
  RotateCcw,
  Database,
  Layers,
  Server,
  Package,
  Factory,
  Headset,
} from "lucide-react";

const navSections = [
  {
    label: "REVENUE & CRM",
    items: [
      { name: "Executive 360", path: "/", icon: LayoutDashboard, badge: "Live" },
      { name: "Account Directory", path: "/customers", icon: Users, badge: "5,721" },
      { name: "Voucher & Campaigns", path: "/campaigns", icon: Megaphone, badge: "ROI" },
      { name: "Predictive Studio", path: "/segmentation", icon: BrainCircuit, badge: "ML" },
    ],
  },
  {
    label: "SUPPLY CHAIN & SRM",
    items: [
      { name: "Vendor Scorecards", path: "/suppliers", icon: Factory, badge: "7" },
      { name: "Service & RMA Desk", path: "/service-desk", icon: Headset, badge: "7.5K" },
      { name: "Merchandise SKUs", path: "/products", icon: Package, badge: "4.7K" },
      { name: "Invoiced Orders", path: "/orders", icon: ShoppingBag, badge: "34.2K" },
    ],
  },
  {
    label: "DATA OPS & TELEMETRY",
    items: [
      { name: "Returns Analytics", path: "/cancellations", icon: RotateCcw, badge: "18%" },
      { name: "Lakehouse Explorer", path: "/warehouse", icon: Layers, badge: "Live" },
    ],
  },
];

const PERSONA_META = {
  "VP Retention Ops": { initials: "VR", dept: "CRM Growth & Churn" },
  "Merchandise SRM": { initials: "MS", dept: "Vendor & Supply Chain" },
  "Service RMA Lead": { initials: "SR", dept: "Customer Support SLA" },
  "Data Architect": { initials: "DA", dept: "HBase & ML Ops" },
};

export default function Sidebar({ isOpen = false, onClose }) {
  const [persona, setPersona] = useState(
    () => localStorage.getItem("apex_persona") || "VP Retention Ops"
  );

  useEffect(() => {
    const handler = () => {
      setPersona(localStorage.getItem("apex_persona") || "VP Retention Ops");
    };
    window.addEventListener("apex_persona_changed", handler);
    return () => window.removeEventListener("apex_persona_changed", handler);
  }, []);

  const meta = PERSONA_META[persona] || PERSONA_META["VP Retention Ops"];

  return (
    <aside className={`app-sidebar ${isOpen ? "mobile-open" : ""}`}>
      {/* Corporate Brand Header */}
      <div className="sidebar-brand">
        <div className="brand-icon-box" style={{ background: "linear-gradient(135deg, #2563eb, #4f46e5)" }}>
          <Database size={18} color="#ffffff" />
        </div>
        <div className="brand-title-group">
          <h2>APEX COMMERCE</h2>
          <span>UNIFIED CRM &amp; SRM SUITE</span>
        </div>
      </div>

      {/* Grouped Navigation */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: "1 1 auto", minHeight: 0, overflowY: "auto" }}>
        {navSections.map((section) => (
          <div key={section.label} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div className="sidebar-section-label">{section.label}</div>
            <nav className="sidebar-nav-list">
              {section.items.map(({ name, path, icon: Icon, badge }) => (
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
                  {badge && <span className="nav-counter-tag">{badge}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Cluster Health Status */}
      <div className="cluster-health-card">
        <div className="cluster-header">
          <Server size={13} color="var(--primary)" />
          <span>Production Cluster</span>
        </div>

        <div className="portfolio-stat-rows">
          <div className="portfolio-stat-item">
            <span className="stat-label">HBase RegionServer</span>
            <span className="stat-val" style={{ color: "var(--success)" }}>:16020 Active</span>
          </div>
          <div className="portfolio-stat-item">
            <span className="stat-label">Tables Managed</span>
            <span className="stat-val">7 HBase Tables</span>
          </div>
        </div>

        <div className="cluster-meta-row">
          <div className="meta-dot online" />
          <span className="meta-text" style={{ flex: 1 }}>ZooKeeper :2181</span>
          <span style={{ fontSize: "10px", fontFamily: "var(--font-mono)", color: "var(--success)", fontWeight: 700 }}>
            &lt;2ms SLA
          </span>
        </div>
      </div>

      {/* Active Corporate Operator Card */}
      <div className="sidebar-user-card">
        <div className="user-avatar-initials" style={{ background: "linear-gradient(135deg, #2563eb, #3b82f6)", color: "#fff" }}>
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
