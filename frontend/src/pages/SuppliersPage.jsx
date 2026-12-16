import { useState, useEffect } from "react";
import {
  Factory,
  PackageCheck,
  ShieldCheck,
  AlertTriangle,
  ClipboardCheck,
  DollarSign,
  Send,
  CheckCircle2,
  Eye,
  Database,
} from "lucide-react";
import api from "../services/api";
import AnimatedNumber from "../components/AnimatedNumber";
import TableSkeleton from "../components/TableSkeleton";

const currFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const compactCurr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 2,
});

export default function SuppliersPage() {
  const [summary, setSummary] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [actionsLog, setActionsLog] = useState([]);
  const [activeTab, setActiveTab] = useState("scorecards"); // scorecards | procurement_log
  const [loading, setLoading] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState(null);

  // PO / CAPA Form State inside Modal
  const [actionType, setActionType] = useState("PURCHASE_ORDER");
  const [stockCode, setStockCode] = useState("MULTI-SKU");
  const [quantity, setQuantity] = useState(400);
  const [estimatedValue, setEstimatedValue] = useState(14000);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    setLoading(true);
    const [sum, vnd, acts] = await Promise.all([
      api.getSrmSummary(),
      api.getSrmVendors(),
      api.getSrmVendorActions(),
    ]);
    if (sum) setSummary(sum);
    if (Array.isArray(vnd)) setVendors(vnd);
    if (Array.isArray(acts)) setActionsLog(acts);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getSrmSummary(),
      api.getSrmVendors(),
      api.getSrmVendorActions(),
    ]).then(([sum, vnd, acts]) => {
      if (!active) return;
      if (sum) setSummary(sum);
      if (Array.isArray(vnd)) setVendors(vnd);
      if (Array.isArray(acts)) setActionsLog(acts);
      setLoading(false);
    });
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedVendor(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const openVendorDossier = (v, defaultAction = "PURCHASE_ORDER") => {
    setSelectedVendor(v);
    setActionType(defaultAction);
    const skuList = defaultAction === "CAPA_NOTICE" ? v.topRiskSkus : v.topSellingSkus;
    const firstSku = skuList?.[0]?.stockCode || "MULTI-SKU";
    setStockCode(firstSku);
    setQuantity(defaultAction === "CAPA_NOTICE" ? 100 : 500);
    setEstimatedValue(defaultAction === "CAPA_NOTICE" ? 4500 : 18500);
      setNotes(
      defaultAction === "CAPA_NOTICE"
        ? `Quality review requested for high-return product ${firstSku}`
        : `Scheduled restock order for ${v.category}`
    );
  };

  const handleSubmitAction = async () => {
    if (!selectedVendor) return;
    setSubmitting(true);
    try {
      const res = await api.submitVendorAction({
        vendorId: selectedVendor.vendorId,
        vendorName: selectedVendor.vendorName,
        actionType,
        stockCode,
        quantity,
        estimatedValue,
        notes,
      });
      setNotice(
        `${res.actionType === "CAPA_NOTICE" ? "Quality Review Notice sent" : "Restock Order submitted"} and saved! (Ref: ${res.rowKey})`
      );
      setSelectedVendor(null);
      await loadData();
    } catch {
      setNotice("Failed submitting supplier request.");
    } finally {
      setSubmitting(false);
      setTimeout(() => setNotice(""), 5000);
    }
  };

  const getGradeBadgeClass = (grade = "") => {
    if (grade.startsWith("A+")) return "success";
    if (grade.startsWith("A")) return "info";
    if (grade.startsWith("B")) return "warning";
    return "danger";
  };

  return (
    <div className="module-content-layout">
      {/* Header */}
      <div className="panel-card-header" style={{ marginBottom: "22px" }}>
        <div>
          <span className="eyebrow-badge">APEX COMMERCE · SUPPLIERS &amp; PURCHASING</span>
          <h1 className="hero-heading" style={{ fontSize: "28px", marginTop: "4px" }}>
            Supplier Scorecards &amp; <em>Restock Orders</em>
          </h1>
          <p className="hero-paragraph" style={{ marginBottom: 0 }}>
            Track vendor product quality, return rates, and on-time ratings, and submit restock purchase orders or quality reviews across your full product catalog.
          </p>
        </div>

        <span className="badge-tag success" style={{ padding: "6px 14px" }}>
          <Database size={13} /> Supplier Ledger Connected
        </span>
      </div>

      {notice && (
        <div className="action-notification-banner" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Tiles */}
      <section className="metrics-summary-grid">
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-primary)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">ACTIVE SUPPLIERS</span>
            <div className="metric-box-icon" style={{ background: "var(--primary-light)", color: "var(--primary)" }}>
              <Factory size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber value={summary?.vendorCount ?? 0} /> Partners
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">{(summary?.totalSkusManaged ?? 0).toLocaleString()} Catalog Products</span>
            <span className="footer-desc">Assigned across store categories</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-success)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">SUPPLIER SALES VOLUME</span>
            <div className="metric-box-icon" style={{ background: "var(--success-light)", color: "var(--success)" }}>
              <DollarSign size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber
              value={summary?.totalVendorRevenue ?? 0}
              formatter={(v) => compactCurr.format(v)}
            />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">Wholesale &amp; Store Sales</span>
            <span className="footer-desc">Confirmed customer sales contribution</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-purple)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">AVG QUALITY &amp; ON-TIME SCORE</span>
            <div className="metric-box-icon" style={{ background: "var(--purple-light)", color: "var(--purple)" }}>
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber
              value={summary?.avgSlaCompliancePct ?? 0}
              formatter={(v) => `${v.toFixed(1)}%`}
            />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--warning)" }}>
              Avg Product Return Defect: {summary?.avgDefectRatePct ?? 0}%
            </span>
            <span className="footer-desc">Measured from customer return rates</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-amber)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">PURCHASE ORDERS &amp; REVIEWS</span>
            <div className="metric-box-icon" style={{ background: "var(--warning-light)", color: "var(--warning)" }}>
              <ClipboardCheck size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber value={actionsLog.length} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--success)" }}>Saved Supplier Activity</span>
            <span className="footer-desc">Restock Orders &amp; Quality Notices</span>
          </div>
        </div>
      </section>

      {/* Navigation Pills */}
      <div className="view-mode-toggle" style={{ marginBottom: "20px", width: "fit-content" }}>
        <button
          className={`toggle-option ${activeTab === "scorecards" ? "selected" : ""}`}
          onClick={() => setActiveTab("scorecards")}
        >
          Supplier Scorecards ({vendors.length})
        </button>
        <button
          className={`toggle-option ${activeTab === "procurement_log" ? "selected" : ""}`}
          onClick={() => setActiveTab("procurement_log")}
        >
          Order &amp; Quality History ({actionsLog.length})
        </button>
      </div>

      {/* TAB 1: Supplier Scorecards */}
      {activeTab === "scorecards" && (
        <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>
              Vendor Performance Scorecards
            </h3>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Check product return rates by category, place restock orders, or send a quality review notice
            </span>
          </div>

          {loading ? (
            <TableSkeleton rows={7} columns={8} />
          ) : (
            <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
              <table className="enterprise-data-table">
                <thead>
                  <tr>
                    <th>Supplier ID</th>
                    <th>Supplier Name &amp; City</th>
                    <th>Category</th>
                    <th>Contact</th>
                    <th style={{ textAlign: "right" }}>Products</th>
                    <th style={{ textAlign: "right" }}>Total Sales</th>
                    <th>Defect Rate</th>
                    <th>Quality Rating</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((v) => (
                    <tr key={v.vendorId} style={{ cursor: "pointer" }} onClick={() => openVendorDossier(v)}>
                      <td><span className="code-identifier">{v.vendorId}</span></td>
                      <td style={{ whiteSpace: "normal", minWidth: "220px" }}>
                        <strong style={{ display: "block", color: "var(--text-main)" }}>{v.vendorName}</strong>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{v.hqLocation} · {v.leadTimeDays}d shipping lead time</span>
                      </td>
                      <td><span className="badge-tag info">{v.category}</span></td>
                      <td>{v.vendorOwner}</td>
                      <td style={{ textAlign: "right" }}><span className="currency-num">{v.skuCount?.toLocaleString()}</span></td>
                      <td style={{ textAlign: "right", color: "var(--success)" }}><span className="currency-num">{currFmt.format(v.totalRevenue)}</span></td>
                      <td>
                        <span className="risk-pct-value" style={{ color: v.defectRatePct > 2.5 ? "var(--danger)" : "var(--success)" }}>
                          {v.defectRatePct}%
                        </span>
                      </td>
                      <td><span className={`badge-tag ${getGradeBadgeClass(v.healthGrade)}`}>{v.healthGrade}</span></td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            className="dispatch-action-tag"
                            onClick={(e) => {
                              e.stopPropagation();
                              openVendorDossier(v, "PURCHASE_ORDER");
                            }}
                          >
                            <PackageCheck size={11} />
                            <span>Place Order</span>
                          </button>
                          <button
                            className="icon-action-btn"
                            title="View Supplier Products & Quality Details"
                            onClick={(e) => {
                              e.stopPropagation();
                              openVendorDossier(v, "CAPA_NOTICE");
                            }}
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Supplier Order & Quality History */}
      {activeTab === "procurement_log" && (
        <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>Supplier Purchase Orders &amp; Quality Notices</h3>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>All vendor restock orders and product quality reviews saved in supplier records</span>
            </div>
            <span className="badge-tag success">{actionsLog.length} Entries</span>
          </div>

          <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
            <table className="enterprise-data-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Supplier</th>
                  <th>Request Type</th>
                  <th>Product Code</th>
                  <th style={{ textAlign: "right" }}>Units</th>
                  <th style={{ textAlign: "right" }}>Estimated Cost</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {actionsLog.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                      No purchase orders or quality notices sent yet. Click any supplier in Scorecards to place an order or request a quality check.
                    </td>
                  </tr>
                ) : (
                  actionsLog.map((act, idx) => (
                    <tr key={`${act.rowKey}-${idx}`}>
                      <td><span style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{act.rowKey}</span></td>
                      <td><strong>{act.vendorName}</strong></td>
                      <td>
                        <span className={`badge-tag ${act.actionType === "CAPA_NOTICE" ? "danger" : "info"}`}>
                          {act.actionType === "CAPA_NOTICE" ? "Quality Review" : "Restock Order"}
                        </span>
                      </td>
                      <td><span className="code-identifier">{act.stockCode}</span></td>
                      <td style={{ textAlign: "right" }}><span className="currency-num">{act.quantity}</span></td>
                      <td style={{ textAlign: "right" }}><span className="currency-num">{currFmt.format(act.estimatedValue)}</span></td>
                      <td><span className="badge-tag success">{act.status === "SLA_ESCALATED" ? "QUALITY FLAGGED" : "ORDER APPROVED"}</span></td>
                      <td style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{act.createdAt}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supplier Details & Order Modal */}
      {selectedVendor && (
        <div className="dossier-overlay" onClick={() => setSelectedVendor(null)}>
          <div className="dossier-dialog" style={{ maxWidth: "780px" }} onClick={(e) => e.stopPropagation()}>
            <div className="dossier-header">
              <div>
                <span className="eyebrow-badge">SUPPLIER PROFILE · {selectedVendor.vendorId}</span>
                <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "20px" }}>{selectedVendor.vendorName}</h2>
                <p>{selectedVendor.category} · City: {selectedVendor.hqLocation} · Contact: <b>{selectedVendor.vendorOwner}</b></p>
              </div>
              <button className="dossier-close-btn" onClick={() => setSelectedVendor(null)}>✕</button>
            </div>

            <div className="dossier-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))" }}>
              <div className="dossier-stat">
                <span className="stat-sublabel">Total Sales</span>
                <span className="stat-highlight" style={{ fontSize: "15px", color: "var(--success)" }}>{currFmt.format(selectedVendor.totalRevenue)}</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Units Delivered</span>
                <span className="stat-highlight" style={{ fontSize: "15px" }}>{selectedVendor.unitsSold?.toLocaleString()}</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Defect Rate</span>
                <span className="stat-highlight" style={{ fontSize: "15px", color: "var(--danger)" }}>{selectedVendor.defectRatePct}%</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">On-Time &amp; Quality</span>
                <span className="stat-highlight" style={{ fontSize: "15px", color: "var(--primary)" }}>{selectedVendor.slaCompliancePct}%</span>
              </div>
            </div>

            {/* Products with Highest Return Rates */}
            <div style={{ marginBottom: "16px" }}>
              <strong style={{ fontSize: "12px", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
                <AlertTriangle size={14} color="var(--warning)" />
                Items Supplied by {selectedVendor.vendorId} with Highest Return Rates
              </strong>
              <div className="table-responsive-container">
                <table className="enterprise-data-table">
                  <thead>
                    <tr>
                      <th>Product Code</th>
                      <th>Item Description</th>
                      <th style={{ textAlign: "right" }}>Sales</th>
                      <th style={{ textAlign: "right" }}>Return Rate</th>
                      <th>Select</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedVendor.topRiskSkus || []).map((sku) => (
                      <tr key={sku.stockCode}>
                        <td><span className="code-identifier">{sku.stockCode}</span></td>
                        <td style={{ maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis" }}>{sku.description}</td>
                        <td style={{ textAlign: "right" }}>{currFmt.format(sku.totalRevenue)}</td>
                        <td style={{ textAlign: "right", color: "var(--danger)", fontWeight: 700 }}>
                          {Math.round((sku.cancellationRate || 0) * 1000) / 10}%
                        </td>
                        <td>
                          <button className="pagination-btn" onClick={() => setStockCode(sku.stockCode)}>Select Item</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Restock Order or Quality Notice Form */}
            <div className="dossier-action-section">
              <div className="action-rule-header">
                <strong>Send Restock Order or Quality Review Notice</strong>
                <span className="badge-tag info">Saves Immediately</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px", marginBottom: "10px" }}>
                <div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "3px" }}>Request Type</span>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                  >
                    <option value="PURCHASE_ORDER">Restock Purchase Order</option>
                    <option value="CAPA_NOTICE">Product Quality Review Notice</option>
                  </select>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "3px" }}>Product Code</span>
                  <input
                    type="text"
                    value={stockCode}
                    onChange={(e) => setStockCode(e.target.value)}
                    style={{ width: "100%", padding: "6px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px", fontFamily: "var(--font-mono)" }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "3px" }}>Units / Est Cost (₹)</span>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      style={{ width: "50%", padding: "6px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                    />
                    <input
                      type="number"
                      value={estimatedValue}
                      onChange={(e) => setEstimatedValue(Number(e.target.value))}
                      style={{ width: "50%", padding: "6px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                    />
                  </div>
                </div>
              </div>

              <input
                type="text"
                placeholder="Delivery instructions or quality review notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ width: "100%", padding: "7px 10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px", marginBottom: "12px" }}
              />

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button className="secondary-button" onClick={() => setSelectedVendor(null)}>Cancel</button>
                <button className="action-btn-primary" onClick={handleSubmitAction} disabled={submitting}>
                  <Send size={13} />
                  <span>{submitting ? "Submitting..." : "Submit to Supplier"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
