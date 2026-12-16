import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  ShoppingBag,
  Flame,
  Zap,
  ArrowUpRight,
  Eye,
  Send,
  CheckCircle2,
  Sliders,
  Download,
  AlertTriangle,
  Activity,
  ShieldCheck,
  Database,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import api from "../services/api";
import AnimatedNumber from "../components/AnimatedNumber";
import TableSkeleton from "../components/TableSkeleton";

const numFmt = new Intl.NumberFormat("en-IN");
const currFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const PIE_COLORS = ["#8b5cf6", "#10b981", "#2563eb", "#f59e0b"];
const SEGMENT_COLORS = {
  Premium: "#8b5cf6",
  Loyal: "#10b981",
  Regular: "#2563eb",
  "Low value": "#f59e0b",
};

// Custom Chart Tooltip
const CustomChartTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: "var(--card-bg)",
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius-sm)",
          padding: "10px 14px",
          boxShadow: "var(--modal-shadow)",
          fontSize: "12px",
        }}
      >
        <div style={{ color: "var(--text-muted)", fontWeight: "600", marginBottom: "4px" }}>
          {label}
        </div>
        <div style={{ color: "var(--primary)", fontWeight: "800", fontSize: "14px", fontFamily: "var(--font-mono)" }}>
          {currFmt.format(payload[0].value)}
        </div>
        <div style={{ fontSize: "10.5px", color: "var(--text-sub)", marginTop: "2px" }}>
          Completed Order Sales
        </div>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [revenueMode, setRevenueMode] = useState("monthly");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [dossierDetails, setDossierDetails] = useState(null);
  const [dossierTab, setDossierTab] = useState("orders");
  const [actionNotice, setActionNotice] = useState("");
  const [highRiskAccounts, setHighRiskAccounts] = useState([]);
  const [riskLoading, setRiskLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      const data = await api.getSummary();
      setSummary(data);
    };
    fetchSummary();

    const handleDataSynced = () => fetchSummary();
    window.addEventListener("crm_data_synced", handleDataSynced);
    return () => window.removeEventListener("crm_data_synced", handleDataSynced);
  }, []);

  useEffect(() => {
    const fetchRisk = async () => {
      try {
        const data = await api.getTopChurnRisk(8);
        if (data && Array.isArray(data) && data.length > 0) {
          setHighRiskAccounts(
            data.map((acc) => ({
              id: acc.cid,
              country: acc.country || "United Kingdom",
              seg: acc.segment || "Low value",
              risk: Number(((acc.churnProb || 0) * 100).toFixed(1)),
              clv: acc.clvPred ? Math.round(acc.clvPred) : 0,
              recency: acc.recency || 0,
              orders: acc.frequency || 1,
              campaign: acc.recommendedCampaign || "M002 Win-back 15% Off",
              campaignId: acc.recommendedCampaign?.startsWith("M004") ? "M004" : "M002",
            }))
          );
        }
      } catch (e) {
        console.warn("Failed to load churn risk:", e);
      } finally {
        setRiskLoading(false);
      }
    };
    fetchRisk();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedCustomer(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fetch full details when inspecting a customer dossier
  useEffect(() => {
    let active = true;
    if (selectedCustomer?.id) {
      api.getCustomerById(selectedCustomer.id)
        .then((data) => {
          if (active) setDossierDetails(data);
        })
        .catch(() => {
          if (active) setDossierDetails(null);
        });
    }
    return () => { active = false; };
  }, [selectedCustomer]);

  const customers = summary?.customers ?? 0;
  const orders = summary?.orders ?? 0;
  const revenue = summary?.totalRevenue ?? 0;
  const highRisk = summary?.highChurnRiskCount ?? 0;
  const avgOrderVal = summary?.avgOrderValue ?? (orders > 0 ? revenue / orders : 0);
  const mlMetrics = summary?.mlMetrics || { auc: 0, r2: 0 };
  const rawMonthly = summary?.monthlyRevenue || [];
  const segmentData = summary?.segmentDistribution || [];
  const maxSegSpend = Math.max(1, ...segmentData.map((s) => Number(s.avgSpend || 0)));

  // Calculate Cumulative Revenue immutably
  const chartData = rawMonthly.reduce((acc, item) => {
    const prev = acc.length > 0 ? acc[acc.length - 1]._cumulative : 0;
    const cum = prev + item.revenue;
    acc.push({
      month: item.month,
      revenue: revenueMode === "cumulative" ? cum : item.revenue,
      _cumulative: cum,
    });
    return acc;
  }, []);

  const displayAccounts = highRiskAccounts;

  const handleTriggerCampaign = async (accId, camp, campId) => {
    const campaignId = campId || (camp?.includes("M004") ? "M004" : "M002");
    setActionNotice(`Sending offer to customer ${accId}...`);
    try {
      const res = await api.dispatchCampaign({
        cid: accId,
        campaignId,
        channel: "EMAIL",
        notes: `Automated customer offer: ${camp}`,
      });
      setActionNotice(
        `Sent "${camp}" to customer ${accId}! Saved to customer record (Ref: ${res.rowKey})`
      );
    } catch {
      setActionNotice(`Failed to send offer "${camp}" to customer ${accId}.`);
    }
    setTimeout(() => setActionNotice(""), 5000);
  };

  const handleExportSummary = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        "Metric,Value",
        `Active Customers,${customers}`,
        `Completed Orders,${orders}`,
        `Total Sales,${revenue}`,
        `Customers Needing Follow-Up,${highRisk}`,
        `Retention Forecast Reliability,${mlMetrics.auc}`,
        `Spend Forecast Accuracy,${mlMetrics.r2}`,
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "portfolio_executive_summary.csv");
    document.body.appendChild(link);
    link.click();
    setActionNotice("Downloaded business summary spreadsheet!");
    setTimeout(() => setActionNotice(""), 3500);
  };

  return (
    <div className="dashboard-content-layout">
      {/* Executive Command Header */}
      <section className="executive-command-header">
        <div className="command-header-left">
          <div className="command-eyebrow">
            <span className="command-eyebrow-badge">APEX COMMERCE · CUSTOMER &amp; SALES OVERVIEW</span>
            <span className="command-meta-sub">• LIVE ORDERS, VENDORS &amp; RETENTION</span>
          </div>

          <h1 className="command-title">
            Apex Commerce 360 &amp; <em>Customer Growth Overview</em>
          </h1>

          <div className="command-subtitle">
            <span className="command-subtitle-tag">
              <Database size={13} color="var(--primary)" />
              <b>{numFmt.format(customers)}</b> Active Customers
            </span>
            <span className="command-subtitle-tag">
              <Zap size={13} color="var(--success)" />
              <b>Instant</b> Score Updates
            </span>
            <span className="command-subtitle-tag">
              <Activity size={13} color="var(--accent)" />
              <b>{numFmt.format(orders)}</b> Completed Orders
            </span>
            <span className="command-subtitle-tag">
              <ShieldCheck size={13} color="var(--warning)" />
              <b>Live</b> Order &amp; Vendor Sync
            </span>
          </div>
        </div>

        <div className="command-header-right">
          <button
            className="action-btn-primary"
            onClick={() => navigate("/customers?filter=high_risk")}
          >
            <Flame size={14} />
            <span>Follow Up At-Risk ({numFmt.format(highRisk)})</span>
          </button>
          <button
            className="secondary-button"
            onClick={() => navigate("/segmentation")}
          >
            <Sliders size={14} />
            <span>What-If Planner</span>
          </button>
          <button className="secondary-button" onClick={handleExportSummary}>
            <Download size={14} />
            <span>Download Summary</span>
          </button>
        </div>
      </section>

      {/* Action Notification Banner */}
      {actionNotice && (
        <div className="action-notification-banner" style={{ marginBottom: "20px" }}>
          <CheckCircle2 size={16} />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* 4 High-Impact Stat Tiles */}
      <section className="metrics-summary-grid">
        {/* Card 1: Total Profiled Customers */}
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-primary)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">ACTIVE CUSTOMERS</span>
            <div className="metric-box-icon" style={{ background: "var(--primary-light)", color: "var(--primary)" }}>
              <Users size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber value={customers} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--success)" }}>
              <ArrowUpRight size={13} /> Verified Store Buyers
            </span>
            <span className="footer-desc">UK &amp; International customer profiles</span>
          </div>
        </div>

        {/* Card 2: Orders & Total Sales */}
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-success)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">TOTAL COMPLETED SALES</span>
            <div className="metric-box-icon" style={{ background: "var(--success-light)", color: "var(--success)" }}>
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber value={revenue} formatter={(v) => currFmt.format(v)} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">
              <b>{numFmt.format(orders)}</b> Completed Orders
            </span>
            <span className="footer-desc">₹{Math.round(avgOrderVal)} average spend per order</span>
          </div>
        </div>

        {/* Card 3: Customers Needing Follow-Up */}
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-danger)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">AT-RISK CUSTOMERS</span>
            <div className="metric-box-icon" style={{ background: "var(--danger-light)", color: "var(--danger)" }}>
              <Flame size={18} />
            </div>
          </div>
          <div className="metric-box-value" style={{ color: "var(--danger)" }}>
            <AnimatedNumber value={highRisk} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--danger)" }}>
              <AlertTriangle size={13} /> {customers > 0 ? ((highRisk / customers) * 100).toFixed(1) : "0.0"}% May Stop Shopping (60%+ Risk)
            </span>
            <span className="footer-desc">Ready for win-back discount offers</span>
          </div>
        </div>

        {/* Card 4: Forecast Reliability */}
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-purple)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">FORECAST RELIABILITY</span>
            <div className="metric-box-icon" style={{ background: "var(--purple-light)", color: "var(--purple)" }}>
              <Zap size={18} />
            </div>
          </div>
          <div className="metric-box-value" style={{ color: "var(--purple)" }}>
            <AnimatedNumber value={(mlMetrics.auc || 0) * 100} formatter={(v) => `${v.toFixed(1)}%`} />{" "}
            <span style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-muted)" }}>Score Match</span>
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">
              Spend Trend Match: <b>{mlMetrics.r2 ? `${(mlMetrics.r2 * 100).toFixed(1)}%` : "-"}</b>
            </span>
            <span className="footer-desc">Verified against 6 months of real sales</span>
          </div>
        </div>
      </section>

      {/* Visual Analytics 2-Column Suite */}
      <div className="dashboard-grid-two-col">
        {/* Left Chart: Sales Velocity */}
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h3>Monthly Sales Over Time</h3>
              <p>Monthly and cumulative store revenue from completed orders</p>
            </div>
            <div className="view-mode-toggle">
              <button
                className={`toggle-option ${revenueMode === "monthly" ? "selected" : ""}`}
                onClick={() => setRevenueMode("monthly")}
              >
                Monthly Sales
              </button>
              <button
                className={`toggle-option ${revenueMode === "cumulative" ? "selected" : ""}`}
                onClick={() => setRevenueMode("cumulative")}
              >
                Cumulative Sales
              </button>
            </div>
          </div>

          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer>
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} stroke="var(--border-color)" />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  stroke="var(--border-color)"
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                  isAnimationActive={true}
                  animationDuration={550}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Chart: Customer Groups */}
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h3>Customer Buying Groups</h3>
              <p>Customers grouped by how often they buy and how much they spend</p>
            </div>
            <span className="panel-header-badge">4 Groups</span>
          </div>

          <div style={{ width: "100%", height: 210, position: "relative" }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={segmentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="count"
                  nameKey="segment"
                  isAnimationActive={true}
                  animationDuration={550}
                >
                  {segmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => [
                    `${numFmt.format(val)} customers (${((val / customers) * 100).toFixed(1)}%)`,
                    name,
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Segment Mini Indicators */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "10px" }}>
            {segmentData.map((seg, idx) => (
              <div
                key={seg.segment}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "11.5px",
                  padding: "4px 8px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--card-bg-subtle)",
                }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                  }}
                />
                <span style={{ fontWeight: "600", color: "var(--text-main)", flex: 1 }}>{seg.segment}</span>
                <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  {numFmt.format(seg.count)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Average Spend by Customer Group */}
      <section className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Spending Overview by Customer Group</h3>
            <p>Average past order spend and customer count across loyalty tiers</p>
          </div>
          <span className="panel-header-pill">{numFmt.format(customers)} Active Customers</span>
        </div>

        <div className="segment-tier-grid">
          {segmentData.map((seg) => (
            <div key={seg.segment} className="tier-detail-card">
              <div className="tier-header-row">
                <span
                  className="tier-badge"
                  style={{
                    backgroundColor: `${SEGMENT_COLORS[seg.segment]}18`,
                    color: SEGMENT_COLORS[seg.segment] || "var(--primary)",
                  }}
                >
                  {seg.segment}
                </span>
                <span className="tier-count">
                  {numFmt.format(seg.count)} ({customers > 0 ? ((seg.count / customers) * 100).toFixed(1) : "0.0"}%)
                </span>
              </div>

              <div className="tier-financial-row">
                <span className="tier-label">Avg Customer Spend:</span>
                <span className="tier-value">
                  ₹{numFmt.format(seg.avgSpend || 0)}
                </span>
              </div>

              <div className="spend-bar-track">
                <div
                  className="spend-bar-fill"
                  style={{
                    width: `${Math.min(100, ((seg.avgSpend || 0) / maxSegSpend) * 100)}%`,
                    backgroundColor: SEGMENT_COLORS[seg.segment] || "var(--primary)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive High-Risk Customers Table */}
      <section className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Customers Needing Follow-Up &amp; Suggested Offers</h3>
            <p>Customers who have gone quiet recently and can be won back with a targeted discount</p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button className="secondary-button" onClick={() => navigate("/customers")}>
              <Users size={14} />
              <span>All Customers ({numFmt.format(customers)})</span>
            </button>
            <button className="action-btn-primary" onClick={() => navigate("/campaigns")}>
              <Send size={14} />
              <span>Open Offer Planner</span>
            </button>
          </div>
        </div>

        {riskLoading ? (
          <TableSkeleton rows={6} columns={8} />
        ) : (
        <div className="table-responsive-container">
          <table className="enterprise-data-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Country</th>
                <th>Group</th>
                <th>Last Order</th>
                <th>Drop-Off Risk</th>
                <th>Expected 12M Spend</th>
                <th>Suggested Offer</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {displayAccounts.map((acc) => (
                <tr key={acc.id}>
                  <td>
                    <span className="code-identifier">{acc.id}</span>
                  </td>
                  <td>{acc.country}</td>
                  <td>
                    <span className="segment-chip">{acc.seg}</span>
                  </td>
                  <td>{acc.recency} days</td>
                  <td>
                    <div className="risk-metric-cell">
                      <span
                        className="risk-pct-value"
                        style={{ color: acc.risk > 75 ? "var(--danger)" : "var(--warning)" }}
                      >
                        {acc.risk}%
                      </span>
                      <div className="risk-meter-container">
                        <div
                          className="risk-meter-bar"
                          style={{
                            width: `${acc.risk}%`,
                            backgroundColor: acc.risk > 75 ? "var(--danger)" : "var(--warning)",
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="currency-num">₹{acc.clv}</span>
                  </td>
                  <td>
                    <button
                      className="dispatch-action-tag"
                      onClick={() => handleTriggerCampaign(acc.id, acc.campaign, acc.campaignId)}
                      title="Send offer directly to customer and save to history"
                    >
                      <Send size={11} />
                      <span>{acc.campaign}</span>
                    </button>
                  </td>
                  <td>
                    <button
                      className="icon-action-btn"
                      onClick={() => setSelectedCustomer(acc)}
                      title="View Customer Summary"
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </section>

      {/* Customer Summary Modal */}
      {selectedCustomer && (
        <div className="dossier-overlay" onClick={() => setSelectedCustomer(null)}>
          <div className="dossier-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="dossier-header">
              <div>
                <span className="command-eyebrow-badge">CUSTOMER PROFILE</span>
                <h2>{selectedCustomer.id}</h2>
                <p>Country: {selectedCustomer.country} · Group: {selectedCustomer.seg}</p>
              </div>
              <button className="dossier-close-btn" onClick={() => setSelectedCustomer(null)}>✕</button>
            </div>

            <div className="dossier-grid">
              <div className="dossier-stat">
                <span className="stat-sublabel">Drop-Off Risk</span>
                <span className="stat-highlight" style={{ color: "var(--danger)" }}>
                  {selectedCustomer.risk}% At Risk
                </span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Expected 12M Spend</span>
                <span className="stat-highlight">₹{selectedCustomer.clv}</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Days Since Last Order</span>
                <span className="stat-highlight">{selectedCustomer.recency} days</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Completed Orders</span>
                <span className="stat-highlight">{selectedCustomer.orders} Orders</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Recommended Offer</span>
                <span className="stat-highlight" style={{ fontSize: "14px", color: "var(--primary)" }}>
                  {selectedCustomer.campaignId || "M002"}
                </span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Record Status</span>
                <span className="stat-highlight" style={{ fontSize: "13px", color: "var(--success)" }}>
                  Verified Profile
                </span>
              </div>
            </div>

            {/* Customer Activity Stream */}
            {dossierDetails && (
              <div style={{ marginTop: "16px", borderTop: "1px solid var(--border-color)", paddingTop: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
                  <div className="view-mode-toggle">
                    <button
                      className={`toggle-option ${dossierTab === "orders" ? "selected" : ""}`}
                      onClick={() => setDossierTab("orders")}
                    >
                      Orders ({dossierDetails.orders?.length || 0})
                    </button>
                    <button
                      className={`toggle-option ${dossierTab === "cancels" ? "selected" : ""}`}
                      onClick={() => setDossierTab("cancels")}
                    >
                      Returns ({dossierDetails.cancellations?.length || 0})
                    </button>
                    <button
                      className={`toggle-option ${dossierTab === "interactions" ? "selected" : ""}`}
                      onClick={() => setDossierTab("interactions")}
                    >
                      Sent Offers ({dossierDetails.interactions?.length || 0})
                    </button>
                  </div>
                  <span className="panel-header-pill">Live History</span>
                </div>
                <div style={{ maxHeight: "160px", overflowY: "auto", fontSize: "12px", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "6px 10px" }}>
                  {dossierTab === "orders" && (
                    dossierDetails.orders && dossierDetails.orders.length > 0 ? (
                      dossierDetails.orders.slice(0, 15).map((ord, idx) => (
                        <div key={`${ord.invoice}-${idx}`} style={{ padding: "6px 0", borderBottom: "1px dashed var(--border-color)", display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                          <span>
                            <strong style={{ fontFamily: "var(--font-mono)", color: "var(--primary)" }}>#{ord.invoice}</strong>
                            <span style={{ color: "var(--text-muted)", marginLeft: "8px" }}>{ord.formattedDate || ord.ts14}</span>
                          </span>
                          <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--success)" }}>
                            {ord.items} items · {currFmt.format(ord.amount || 0)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p style={{ margin: "6px 0", color: "var(--text-muted)" }}>No completed orders found for this customer.</p>
                    )
                  )}
                  {dossierTab === "cancels" && (
                    dossierDetails.cancellations && dossierDetails.cancellations.length > 0 ? (
                      dossierDetails.cancellations.slice(0, 15).map((cn, idx) => (
                        <div key={`${cn.invoice}-${idx}`} style={{ padding: "6px 0", borderBottom: "1px dashed var(--border-color)", display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                          <span>
                            <strong style={{ fontFamily: "var(--font-mono)", color: "var(--danger)" }}>#{cn.invoice}</strong>
                            <span style={{ color: "var(--text-muted)", marginLeft: "8px" }}>{cn.formattedDate || cn.ts14}</span>
                          </span>
                          <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--danger)" }}>
                            -{currFmt.format(Math.abs(cn.amount || 0))}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p style={{ margin: "6px 0", color: "var(--text-muted)" }}>Zero cancelled or returned orders for this customer.</p>
                    )
                  )}
                  {dossierTab === "interactions" && (
                    dossierDetails.interactions && dossierDetails.interactions.length > 0 ? (
                      dossierDetails.interactions.map((it, idx) => (
                        <div key={`${it.rowKey}-${idx}`} style={{ padding: "6px 0", borderBottom: "1px dashed var(--border-color)", display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                          <span style={{ color: "var(--primary)", fontWeight: "600" }}>
                            {it.campaign || "M002"} Offer · {it.channel || "Email"} ({it.rowKey})
                          </span>
                          <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{it.formattedDate || it.timestamp}</span>
                        </div>
                      ))
                    ) : (
                      <p style={{ margin: "6px 0", color: "var(--text-muted)" }}>
                        No offers or vouchers sent to this customer yet.
                      </p>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="dossier-action-section">
              <div className="action-rule-header">
                <strong>Recommended Follow-Up Offer</strong>
                <span style={{ color: "var(--danger)", fontWeight: "700" }}>High Priority</span>
              </div>
              <p style={{ fontSize: "12.5px", color: "var(--text-sub)", lineHeight: "1.5" }}>
                This customer has not ordered in {selectedCustomer.recency} days ({selectedCustomer.risk}% drop-off risk). Sending <b>{selectedCustomer.campaign}</b> helps encourage their next repeat purchase.
              </p>

              <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
                <button
                  className="secondary-button"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => {
                    navigate(`/segmentation?cid=${selectedCustomer.id}&recency=${selectedCustomer.recency}&monetary=${selectedCustomer.clv}`);
                    setSelectedCustomer(null);
                  }}
                >
                  <Sliders size={13} />
                  <span>Check What-If Scenarios</span>
                </button>
                <button
                  className="action-btn-primary"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => {
                    handleTriggerCampaign(selectedCustomer.id, selectedCustomer.campaign, selectedCustomer.campaignId);
                    setSelectedCustomer(null);
                  }}
                >
                  <Send size={13} />
                  <span>Send Offer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
