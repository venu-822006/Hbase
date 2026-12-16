import { useState, useEffect, useCallback } from "react";
import {
  Database,
  Layers,
  HardDrive,
  Cpu,
  CheckCircle2,
  Eye,
  RefreshCw,
  Terminal,
  Play,
  ArrowRight,
  Table2,
  KeyRound,
  Clock,
  FileSpreadsheet,
} from "lucide-react";
import api from "../services/api";
import TableSkeleton from "../components/TableSkeleton";

const BOOK_LABELS = {
  crm_customer: "Customer Profiles",
  crm_orders: "Completed Orders",
  crm_cancellations: "Returns & Refunds",
  crm_interaction: "Sent Offers & Vouchers",
  crm_campaign: "Promotion Programs",
  srm_vendor_po: "Supplier Orders & Reviews",
  srm_service_ticket: "Support & Return Claims",
};

const DATASET_DISPLAY = {
  "ds-raw-transactions": {
    tierLabel: "ORIGINAL SALES LOG",
    name: "Original Retail Sales History",
    description: "Complete 2-year retail purchase log containing customer orders, product items, prices, and countries.",
    location: "Archived Sales File",
    formatLabel: "Store Transaction File",
  },
  "ds-customer-profiles": {
    tierLabel: "ORGANIZED LEDGERS",
    name: "Customer Profiles & Loyalty Scores",
    description: "Cleaned list of store buyers with country, first order date, loyalty group, drop-off risk, and 12-month expected spend.",
    location: "Live Customer Profiles Ledger",
    formatLabel: "Buyer Directory",
  },
  "ds-orders-facts": {
    tierLabel: "ORGANIZED LEDGERS",
    name: "Completed Customer Orders",
    description: "Verified completed purchases with customer ID, order date, item quantity, and total amount paid.",
    location: "Live Orders Ledger",
    formatLabel: "Order Records",
  },
  "ds-cancellations-friction": {
    tierLabel: "ORGANIZED LEDGERS",
    name: "Returns & Cancelled Orders",
    description: "Recorded customer returns, refunds, and cancellations tracked alongside loyalty scores.",
    location: "Live Returns Ledger",
    formatLabel: "Return Records",
  },
  "ds-products-catalog": {
    tierLabel: "ORGANIZED LEDGERS",
    name: "Product Catalog & Return Summary",
    description: "Full store product list showing average prices, total units sold, revenue, and return rates.",
    location: "Store Product Catalog",
    formatLabel: "Product List",
  },
  "ds-campaign-playbooks": {
    tierLabel: "OFFERS & INSIGHTS",
    name: "Promotion & Voucher Programs",
    description: "Active customer offer rules covering Win-Back Discounts, Loyalty Rewards, Welcome Offers, and Seasonal Sales.",
    location: "Live Promotion Programs Ledger",
    formatLabel: "Offer Programs",
  },
  "ds-interactions-log": {
    tierLabel: "OFFERS & INSIGHTS",
    name: "Sent Offers & Voucher Activity",
    description: "Live record of every discount voucher and promotional offer sent to customers.",
    location: "Live Customer Offer History",
    formatLabel: "Sent Offer Log",
  },
  "ds-mllib-evaluations": {
    tierLabel: "OFFERS & INSIGHTS",
    name: "Customer Retention & Spend Forecasts",
    description: "Scored customer loyalty forecasts and 12-month spend projections updated from real store purchases.",
    location: "Forecast Summary File",
    formatLabel: "Customer Forecasts",
  },
};

const FIELD_LABELS = {
  cid: "Customer ID",
  country: "Country",
  first_order_date: "First Order Date",
  churn_prob: "Drop-Off Risk",
  clv_pred: "Expected 12M Spend",
  segment: "Customer Group",
  ts14: "Order Date/Time",
  invoice: "Order Number",
  amount: "Amount (₹)",
  items: "Item Count",
  id: "Program Code",
  name: "Program Name",
  channel: "Delivery Channel",
  rule: "Eligibility Rule",
  type: "Offer Action",
  campaign: "Program Code",
  notes: "Offer Notes",
  status: "Status",
  vendorId: "Supplier ID",
  vendorName: "Supplier Name",
  actionType: "Request Type",
  stockCode: "Product Code",
  quantity: "Units",
  estimatedValue: "Estimated Cost",
  createdAt: "Created Date",
  ticketId: "Case ID",
  owner: "Assigned Rep",
  resolution: "Resolution Note",
};

const SECTION_LABELS = {
  profile: "Customer Info",
  ml: "Forecast Score",
  info: "Order Details",
  detail: "Program Info",
  activity: "Offer Log",
  po: "Supplier Order",
  ticket: "Support Case",
};

export default function WarehousePage() {
  const [lineage, setLineage] = useState(null);
  const [pipelineStatus, setPipelineStatus] = useState(null);
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");

  // Live Dataset Inspector Modal State
  const [inspectedId, setInspectedId] = useState(null);
  const [inspectData, setInspectData] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  // Live Native HBase Cell Probe Console State
  const [probeTable, setProbeTable] = useState("crm_customer");
  const [probeKey, setProbeKey] = useState("C014095");
  const [probeResult, setProbeResult] = useState(null);
  const [probing, setProbing] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [lin, pipe] = await Promise.all([
      api.getWarehouseLineage(),
      api.getPipelineStatus(),
    ]);
    if (lin) setLineage(lin);
    if (pipe) setPipelineStatus(pipe);
    setLoading(false);
  }, []);

  const runProbe = useCallback(async (table = probeTable, key = probeKey) => {
    if (!key.trim()) return;
    setProbing(true);
    const res = await api.probeHBaseRow(table, key.trim());
    setProbeResult(res);
    setProbing(false);
  }, [probeTable, probeKey]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getWarehouseLineage(),
      api.getPipelineStatus(),
      api.probeHBaseRow("crm_customer", "C014095"),
    ]).then(([lin, pipe, probeRes]) => {
      if (!active) return;
      if (lin) setLineage(lin);
      if (pipe) setPipelineStatus(pipe);
      if (probeRes) setProbeResult(probeRes);
      setLoading(false);
    });
    const onKey = (e) => {
      if (e.key === "Escape") setInspectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleInspectDataset = async (datasetId) => {
    setInspectedId(datasetId);
    setInspectData(null);
    setInspectLoading(true);
    const res = await api.inspectWarehouseDataset(datasetId, 12);
    setInspectData(res);
    setInspectLoading(false);
  };

  const handleSyncLakehouse = async () => {
    setSyncing(true);
    setNotice("Refreshing store records and checking latest order & supplier logs...");
    await api.triggerPipeline("sync");
    await loadAll();
    setSyncing(false);
    setNotice("Store records and lookup books refreshed!");
    setTimeout(() => setNotice(""), 4000);
  };

  const datasets = lineage?.datasets || [];
  const filteredDatasets = datasets.filter((d) => {
    if (selectedTier === "ALL") return true;
    return d.tier.toLowerCase().includes(selectedTier.toLowerCase());
  });

  const getTierBadgeClass = (tier = "") => {
    if (tier.includes("Bronze")) return "info";
    if (tier.includes("Silver")) return "success";
    return "warning";
  };

  const hbaseTables = pipelineStatus?.hbase?.tablesFound || [
    "crm_campaign",
    "crm_cancellations",
    "crm_customer",
    "crm_interaction",
    "crm_orders",
  ];

  const parseSchemaTokens = (schemaStr = "") =>
    schemaStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <div className="module-content-layout">
      {/* Header */}
      <div className="panel-card-header" style={{ marginBottom: "22px" }}>
        <div>
          <span className="eyebrow-badge">APEX COMMERCE · STORE LEDGER &amp; RECORD LOOKUP</span>
          <h1 className="hero-heading" style={{ fontSize: "28px", marginTop: "4px" }}>
            Store Records &amp; <em>Quick Lookup</em>
          </h1>
          <p className="hero-paragraph" style={{ marginBottom: 0 }}>
            Browse organized sales, customer, product, supplier, and offer records and look up any specific customer or order ID immediately.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="badge-tag success" style={{ padding: "6px 12px" }}>
            <CheckCircle2 size={13} />
            <span>{lineage?.clusterStatus === "UP" ? "Store Records Online" : "Store Records Connected"}</span>
          </span>
          <button className="action-btn-primary" onClick={handleSyncLakehouse} disabled={syncing}>
            <RefreshCw size={13} className={syncing ? "spin-icon" : ""} />
            <span>{syncing ? "Refreshing..." : "Refresh Records"}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="action-notification-banner" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* Top Record Summary Cards */}
      <section className="metrics-summary-grid">
        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-primary)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">SALES HISTORY ARCHIVE</span>
            <div className="metric-box-icon" style={{ background: "var(--primary-light)", color: "var(--primary)" }}>
              <HardDrive size={18} />
            </div>
          </div>
          <div className="metric-box-value">87.2 MB</div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--success)" }}>Complete Sales History</span>
            <span className="footer-desc">2 years of retail orders &amp; returns</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-success)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">ACTIVE RECORD BOOKS</span>
            <div className="metric-box-icon" style={{ background: "var(--success-light)", color: "var(--success)" }}>
              <Database size={18} />
            </div>
          </div>
          <div className="metric-box-value">{hbaseTables.length} Active</div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--success)" }}>All Ledgers Synced</span>
            <span className="footer-desc">Customers, Orders, Offers, Vendors &amp; Support</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-purple)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">ORGANIZED COLLECTIONS</span>
            <div className="metric-box-icon" style={{ background: "var(--purple-light)", color: "var(--purple)" }}>
              <Layers size={18} />
            </div>
          </div>
          <div className="metric-box-value">{lineage?.totalDatasets ?? 0} Record Sets</div>
          <div className="metric-box-footer">
            <span className="footer-code">{(lineage?.totalRecordsAcrossTiers ?? 0).toLocaleString()} saved records</span>
            <span className="footer-desc">Sales · Buyers · Offers &amp; Support</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-amber)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">LOOKUP RESPONSE TIME</span>
            <div className="metric-box-icon" style={{ background: "var(--warning-light)", color: "var(--warning)" }}>
              <Cpu size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            {probeResult?.latencyMs !== undefined ? `${probeResult.latencyMs} ms` : "< 2 ms"}
          </div>
          <div className="metric-box-footer">
            <span className="footer-code" style={{ color: "var(--success)" }}>Direct Record Lookup</span>
            <span className="footer-desc">Live lookup speed</span>
          </div>
        </div>
      </section>

      {/* Browse by Stage */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Browse Records by Stage (Click to Filter)</h3>
            <p>Select any stage below to view original purchase history, organized business ledgers, or loyalty offers</p>
          </div>
          <button
            className="pagination-btn"
            onClick={() => setSelectedTier("ALL")}
            style={{ fontWeight: selectedTier === "ALL" ? 700 : 500 }}
          >
            Show All ({datasets.length})
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", alignItems: "stretch" }}>
          {[
            {
              tierKey: "Bronze",
              badge: "STAGE 01 · ORIGINAL SALES",
              badgeClass: "info",
              title: "Original Sales History",
              sub: "Complete 2-year customer purchase log from all global retail stores and invoices.",
              meta: "Full Historical Transaction Log",
            },
            {
              tierKey: "Silver",
              badge: "STAGE 02 · CLEANED LEDGERS",
              badgeClass: "success",
              title: "Customers, Orders & Catalog",
              sub: "Organized directories for verified customers, completed orders, returns & product catalog.",
              meta: "Structured Business Directories",
            },
            {
              tierKey: "Gold",
              badge: "STAGE 03 · OFFERS & INSIGHTS",
              badgeClass: "warning",
              title: "Loyalty Scores & Sent Offers",
              sub: "Customer retention forecasts, active discount programs & live sent voucher activity.",
              meta: "Ready for Customer Outreach",
            },
          ].map((stage) => {
            const active = selectedTier === stage.tierKey;
            return (
              <div
                key={stage.tierKey}
                className="tier-detail-card"
                onClick={() => setSelectedTier(active ? "ALL" : stage.tierKey)}
                style={{
                  cursor: "pointer",
                  borderColor: active ? "var(--primary)" : undefined,
                  boxShadow: active ? "0 0 0 2px var(--primary-light)" : undefined,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className={`badge-tag ${stage.badgeClass}`}>{stage.badge}</span>
                  <ArrowRight size={13} color={active ? "var(--primary)" : "var(--text-muted)"} />
                </div>
                <strong style={{ fontSize: "14px", color: "var(--text-main)" }}>{stage.title}</strong>
                <p style={{ fontSize: "12px", color: "var(--text-sub)", lineHeight: 1.45, flex: 1 }}>
                  {stage.sub}
                </p>
                <span className="code-identifier" style={{ fontSize: "10.5px", width: "fit-content" }}>
                  {stage.meta}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Store Record Collections */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>
              Store Record Collections{" "}
              {selectedTier !== "ALL" && `(${selectedTier === "Bronze" ? "Original Sales" : selectedTier === "Silver" ? "Cleaned Ledgers" : "Offers & Insights"})`}
            </h3>
            <p>Click &quot;View Sample Records&quot; on any collection below to preview live customer, order, or product entries</p>
          </div>
          <div className="view-mode-toggle">
            {[
              { key: "ALL", label: `All (${datasets.length})` },
              { key: "Bronze", label: "Original Sales" },
              { key: "Silver", label: "Cleaned Ledgers" },
              { key: "Gold", label: "Offers & Insights" },
            ].map((t) => (
              <button
                key={t.key}
                className={`toggle-option ${selectedTier === t.key ? "selected" : ""}`}
                onClick={() => setSelectedTier(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
            {filteredDatasets.map((d) => {
              const info = DATASET_DISPLAY[d.id] || {};
              return (
              <div
                key={d.id}
                style={{
                  backgroundColor: "var(--card-bg-subtle)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius-md)",
                  padding: "18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className={`badge-tag ${getTierBadgeClass(d.tier)}`}>
                    {info.tierLabel || d.tier.toUpperCase()}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>
                    {d.size} · {d.recordCount?.toLocaleString()} records
                  </span>
                </div>

                <div>
                  <h4 style={{ fontSize: "15px", fontWeight: "800", color: "var(--text-main)", margin: "2px 0 4px" }}>
                    {info.name || d.name}
                  </h4>
                  <p style={{ fontSize: "12px", color: "var(--text-sub)", lineHeight: 1.45 }}>
                    {info.description || d.description}
                  </p>
                </div>

                <div style={{ padding: "8px 10px", backgroundColor: "var(--card-bg)", borderRadius: "var(--radius-xs)", border: "1px solid var(--border-color)", fontSize: "11px" }}>
                  <span style={{ color: "var(--text-muted)", display: "block", marginBottom: "3px", fontWeight: 700 }}>
                    RECORD SOURCE:
                  </span>
                  <span style={{ color: "var(--primary)", fontWeight: 600 }}>
                    {info.location || d.storage}
                  </span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                  {parseSchemaTokens(d.schema).slice(0, 5).map((tok) => {
                    const cleanKey = tok.split("[")[0].split(":").pop().trim();
                    return (
                      <span key={tok} className="segment-chip" style={{ fontSize: "10px" }}>
                        {FIELD_LABELS[cleanKey] || cleanKey}
                      </span>
                    );
                  })}
                  {parseSchemaTokens(d.schema).length > 5 && (
                    <span className="segment-chip" style={{ fontSize: "10px" }}>
                      +{parseSchemaTokens(d.schema).length - 5} more
                    </span>
                  )}
                </div>

                <div style={{ marginTop: "auto", paddingTop: "8px", borderTop: "1px dashed var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    {info.formatLabel || "Verified Record Book"}
                  </span>
                  <button
                    className="action-btn-primary"
                    style={{ padding: "6px 14px", fontSize: "12px" }}
                    onClick={() => handleInspectDataset(d.id)}
                  >
                    <Eye size={13} />
                    <span>View Sample Records</span>
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Instant Customer, Order & Offer Lookup */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h3>Instant Record Lookup</h3>
            <p>Look up a specific customer ID, order reference, or offer code directly in our live store ledgers</p>
          </div>
          <span className="badge-tag info">
            <Terminal size={12} /> Direct Record Search
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", marginBottom: "14px" }}>
          <select
            value={probeTable}
            onChange={(e) => setProbeTable(e.target.value)}
            style={{
              padding: "8px 14px",
              borderRadius: "var(--radius-pill)",
              backgroundColor: "var(--card-bg-subtle)",
              border: "1px solid var(--border-color)",
              fontSize: "12.5px",
              fontWeight: 600,
              color: "var(--text-main)",
            }}
          >
            {hbaseTables.map((t) => (
              <option key={t} value={t}>{BOOK_LABELS[t] || t}</option>
            ))}
          </select>

          <div className="global-search-container" style={{ maxWidth: "320px", margin: 0 }}>
            <KeyRound size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Enter Customer ID or Offer Code (e.g. C014095, M002)..."
              value={probeKey}
              onChange={(e) => setProbeKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runProbe()}
              style={{ background: "transparent", border: "none", outline: "none", width: "100%", fontSize: "12.5px", fontFamily: "var(--font-mono)", color: "var(--text-main)" }}
            />
          </div>

          <button className="action-btn-primary" onClick={() => runProbe()} disabled={probing}>
            <Play size={13} />
            <span>{probing ? "Searching..." : "Look Up Record"}</span>
          </button>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>Examples:</span>
            {[
              { t: "crm_customer", k: "C014095", label: "Customer C014095" },
              { t: "crm_orders", k: "C014095", label: "Orders for C014095" },
              { t: "crm_interaction", k: "C014095", label: "Offers for C014095" },
              { t: "crm_campaign", k: "M002", label: "Program M002" },
            ].map((q) => (
              <button
                key={`${q.t}-${q.k}`}
                className="pagination-btn"
                onClick={() => {
                  setProbeTable(q.t);
                  setProbeKey(q.k);
                  runProbe(q.t, q.k);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lookup Results */}
        {probeResult && (
          <div style={{ borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)", overflow: "hidden" }}>
            <div
              style={{
                background: "#090d16",
                color: "#e2e8f0",
                padding: "10px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
                fontFamily: "var(--font-mono)",
                fontSize: "11.5px",
              }}
            >
              <span>
                Record Lookup: {BOOK_LABELS[probeResult.table] || probeResult.table} · Search: &apos;{probeResult.queryKey}&apos;
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
                <span style={{ color: "#10b981", fontWeight: 700 }}>
                  <Clock size={11} style={{ display: "inline", marginRight: "4px" }} />
                  {probeResult.latencyMs ?? "-"} ms
                </span>
                <span>{probeResult.matchedRowCount || 0} record(s) · {probeResult.cells?.length || 0} details</span>
              </span>
            </div>

            {probeResult.cells && probeResult.cells.length > 0 ? (
              <div className="table-responsive-container" style={{ border: "none", borderRadius: 0, maxHeight: "280px" }}>
                <table className="enterprise-data-table">
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Category</th>
                      <th>Detail Field</th>
                      <th>Saved Value</th>
                      <th>Updated Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {probeResult.cells.slice(0, 30).map((cell, i) => (
                      <tr key={`${cell.rowKey}-${cell.family}-${cell.qualifier}-${i}`}>
                        <td><span className="code-identifier">{cell.rowKey}</span></td>
                        <td><span className="badge-tag info">{SECTION_LABELS[cell.family] || cell.family}</span></td>
                        <td style={{ fontWeight: 700 }}>{FIELD_LABELS[cell.qualifier] || cell.qualifier}</td>
                        <td style={{ fontFamily: "var(--font-mono)", color: "var(--success)", fontWeight: 600 }}>{cell.value}</td>
                        <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-muted)" }}>
                          {cell.timestamp ? new Date(Number(cell.timestamp)).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: "24px", textAlign: "center", fontSize: "12.5px", color: "var(--text-muted)" }}>
                {probeResult.error || `No matching details found in "${BOOK_LABELS[probeResult.table] || probeResult.table}" for "${probeResult.queryKey}". Try another customer or program code above.`}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sample Record Preview Modal */}
      {inspectedId && (
        <div className="dossier-overlay" onClick={() => setInspectedId(null)}>
          <div
            className="dossier-dialog"
            style={{ maxWidth: "920px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dossier-header">
              <div>
                <span className="eyebrow-badge">
                  LIVE RECORD PREVIEW · {DATASET_DISPLAY[inspectedId]?.tierLabel || "RECORDS"}
                </span>
                <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "20px" }}>
                  {DATASET_DISPLAY[inspectedId]?.name || inspectData?.metadata?.name || inspectedId}
                </h2>
                <p>
                  Source: <b>{inspectData?.hbaseScannedLive ? "Live Store Book" : "Verified Store Archive"}</b> · Lookup Speed:{" "}
                  <b style={{ color: "var(--success)" }}>{inspectData?.queryLatencyMs ?? "-"} ms</b>
                </p>
              </div>
              <button className="dossier-close-btn" onClick={() => setInspectedId(null)}>✕</button>
            </div>

            {inspectLoading ? (
              <TableSkeleton rows={6} columns={5} />
            ) : inspectData ? (
              <>
                <div className="dossier-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Total Saved Records</span>
                    <span className="stat-highlight" style={{ fontSize: "16px" }}>
                      {inspectData.metadata?.recordCount?.toLocaleString()}
                    </span>
                  </div>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Storage Size</span>
                    <span className="stat-highlight" style={{ fontSize: "16px" }}>
                      {inspectData.metadata?.size}
                    </span>
                  </div>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Record Status</span>
                    <span className="stat-highlight" style={{ fontSize: "14px", color: "var(--success)" }}>
                      {inspectData.hbaseScannedLive ? "LIVE STORE LEDGER" : "VERIFIED ARCHIVE"}
                    </span>
                  </div>
                </div>

                {/* Included Information Fields */}
                <div style={{ marginBottom: "16px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                    Details Included
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {parseSchemaTokens(inspectData.metadata?.schema).map((tok) => {
                      const cleanKey = tok.split("[")[0].split(":").pop().trim();
                      return (
                        <span key={tok} className="code-identifier" style={{ fontSize: "11px" }}>
                          {FIELD_LABELS[cleanKey] || cleanKey}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Sample Records Table */}
                <div style={{ marginBottom: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--text-main)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Table2 size={14} color="var(--primary)" />
                      Sample Entries ({inspectData.sampleRows?.length || 0} shown)
                    </span>
                    <span className="badge-tag info">
                      <FileSpreadsheet size={11} /> Verified Store Records
                    </span>
                  </div>

                  <div className="table-responsive-container" style={{ maxHeight: "300px" }}>
                    <table className="enterprise-data-table">
                      <thead>
                        <tr>
                          {(inspectData.headers || []).map((h) => {
                            const cleanKey = h.split("(")[0].split(":").pop().trim();
                            return (
                              <th key={h}>
                                {cleanKey === "rowKey" ? "Record ID" : FIELD_LABELS[cleanKey] || cleanKey}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {(inspectData.sampleRows || []).map((row, idx) => (
                          <tr key={idx}>
                            {(inspectData.headers || []).map((h) => (
                              <td key={h} style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px" }}>
                                {row[h] !== undefined && row[h] !== null ? String(row[h]) : "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                  {inspectData.hbaseTable ? (
                    <button
                      className="secondary-button"
                      onClick={() => {
                        setProbeTable(inspectData.hbaseTable);
                        if (inspectData.hbaseTable === "crm_campaign") setProbeKey("M002");
                        else setProbeKey("C014095");
                        runProbe(
                          inspectData.hbaseTable,
                          inspectData.hbaseTable === "crm_campaign" ? "M002" : "C014095"
                        );
                        setInspectedId(null);
                      }}
                    >
                      <Terminal size={13} />
                      <span>Search &apos;{BOOK_LABELS[inspectData.hbaseTable] || inspectData.hbaseTable}&apos; in Instant Lookup</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                      Source: {DATASET_DISPLAY[inspectedId]?.location || "Verified Store Records"}
                    </span>
                  )}
                  <button className="primary-button" onClick={() => setInspectedId(null)}>
                    Close Preview
                  </button>
                </div>
              </>
            ) : (
              <div style={{ padding: "30px", textAlign: "center", color: "var(--danger)" }}>
                Unable to load sample records right now.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
