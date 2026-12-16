import { useState, useEffect, useCallback } from "react";
import {
  Headset,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Search,
  ChevronLeft,
  ChevronRight,
  Send,
  Database,
} from "lucide-react";
import api from "../services/api";
import AnimatedNumber from "../components/AnimatedNumber";
import TableSkeleton from "../components/TableSkeleton";

const currFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const TEAM_OWNERS = ["Priya Nair", "Arjun Mehta", "Elena Rostova", "David Kim"];

export default function ServiceDeskPage() {
  const [summary, setSummary] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editStatus, setEditStatus] = useState("IN_PROGRESS");
  const [editOwner, setEditOwner] = useState("Priya Nair");
  const [editResolution, setEditResolution] = useState("");
  const [issueCredit, setIssueCredit] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSummary = () => {
    api.getSrmSummary().then((res) => res && setSummary(res));
  };

  useEffect(() => {
    fetchSummary();
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedTicket(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const res = await api.getSrmTickets({
      page,
      size: 25,
      status: statusFilter === "ALL" ? "" : statusFilter,
      priority: priorityFilter === "ALL" ? "" : priorityFilter,
      search,
    });
    if (res) {
      setTickets(res.content || []);
      setTotalPages(res.totalPages || 1);
      setTotalElements(res.totalElements || 0);
    }
    setLoading(false);
  }, [page, statusFilter, priorityFilter, search]);

  useEffect(() => {
    const delay = search ? 140 : 0;
    const timer = setTimeout(() => {
      loadTickets();
    }, delay);
    return () => clearTimeout(timer);
  }, [search, loadTickets]);

  const openTicketModal = (t) => {
    setSelectedTicket(t);
    setEditStatus(t.status || "IN_PROGRESS");
    setEditOwner(t.owner || "Priya Nair");
    setEditResolution(t.resolution === "Pending triage" ? "Approve RMA credit & schedule replacement" : t.resolution);
    setIssueCredit(t.churnProb >= 0.5);
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setSaving(true);
    try {
      const res = await api.updateSrmTicket({
        ticketId: selectedTicket.ticketId,
        cid: selectedTicket.cid,
        status: editStatus,
        owner: editOwner,
        resolution: editResolution,
        issueCredit,
      });
      setNotice(
        `Ticket ${res.ticketId} updated to ${res.status} in HBase srm_service_ticket${issueCredit ? " + Retention credit logged!" : "!"}`
      );
      setSelectedTicket(null);
      await loadTickets();
      fetchSummary();
    } catch {
      setNotice("Failed updating ticket state.");
    } finally {
      setSaving(false);
      setTimeout(() => setNotice(""), 5000);
    }
  };

  const getPriorityBadge = (p = "") => {
    if (p.includes("P1")) return "danger";
    if (p.includes("P2")) return "warning";
    return "info";
  };

  const getStatusBadge = (s = "") => {
    if (s === "RESOLVED") return "success";
    if (s === "ESCALATED") return "danger";
    if (s === "IN_PROGRESS") return "info";
    return "warning";
  };

  return (
    <div className="module-content-layout">
      {/* Header */}
      <div className="panel-card-header" style={{ marginBottom: "22px" }}>
        <div>
          <span className="eyebrow-badge">APEX SRM · CUSTOMER SUPPORT &amp; RMA RESOLUTION DESK</span>
          <h1 className="hero-heading" style={{ fontSize: "28px", marginTop: "4px" }}>
            Service Desk &amp; <em>RMA SLA Queue</em>
          </h1>
          <p className="hero-paragraph" style={{ marginBottom: 0 }}>
            Prioritized customer return &amp; refund cases auto-triaged by ML churn probability and order exposure with live HBase SLA persistence.
          </p>
        </div>

        <span className="badge-tag success" style={{ padding: "6px 14px" }}>
          <Database size={13} /> HBase Table: srm_service_ticket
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
            <span className="metric-box-title">TOTAL RMA &amp; RETURN CASES</span>
            <div className="metric-box-icon" style={{ background: "var(--primary-light)", color: "var(--primary)" }}>
              <Headset size={18} />
            </div>
          </div>
          <div className="metric-box-value">
            <AnimatedNumber value={summary?.totalRmaEvents || 7517} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">Joined with ML Churn Risk</span>
            <span className="footer-desc">Auto-prioritized by P1/P2/P3 SLA</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-danger)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">PRIORITY 1 SLA TARGET</span>
            <div className="metric-box-icon" style={{ background: "var(--danger-light)", color: "var(--danger)" }}>
              <Clock size={18} />
            </div>
          </div>
          <div className="metric-box-value" style={{ color: "var(--danger)" }}>4 Hours</div>
          <div className="metric-box-footer">
            <span className="footer-code">VIP &amp; Churn ≥75% Accounts</span>
            <span className="footer-desc">Immediate save escalation queue</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-success)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">RESOLVED IN SESSION / HBASE</span>
            <div className="metric-box-icon" style={{ background: "var(--success-light)", color: "var(--success)" }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="metric-box-value" style={{ color: "var(--success)" }}>
            <AnimatedNumber value={summary?.ticketsResolved || 0} />
          </div>
          <div className="metric-box-footer">
            <span className="footer-code">Persisted in srm_service_ticket</span>
            <span className="footer-desc">Includes closed-loop save credits</span>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-accent-line" style={{ background: "var(--grad-amber)" }} />
          <div className="metric-box-header">
            <span className="metric-box-title">RETENTION SAVE INTEGRATION</span>
            <div className="metric-box-icon" style={{ background: "var(--warning-light)", color: "var(--warning)" }}>
              <ShieldAlert size={18} />
            </div>
          </div>
          <div className="metric-box-value">Dual-Commit</div>
          <div className="metric-box-footer">
            <span className="footer-code">Ticket + M002 Credit</span>
            <span className="footer-desc">Writes to HBase ticket &amp; interaction</span>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <div className="panel-card" style={{ padding: "16px 20px", marginBottom: "20px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", justifyContent: "space-between" }}>
          <div className="global-search-container" style={{ maxWidth: "340px", margin: 0 }}>
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Search Ticket ID, Customer ID, Country or Owner..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              style={{ background: "transparent", border: "none", outline: "none", width: "100%", fontSize: "12.5px", color: "var(--text-main)" }}
            />
          </div>

          <div className="view-mode-toggle">
            {["ALL", "ESCALATED", "OPEN", "IN_PROGRESS", "RESOLVED"].map((st) => (
              <button
                key={st}
                className={`toggle-option ${statusFilter === st ? "selected" : ""}`}
                onClick={() => { setStatusFilter(st); setPage(0); }}
              >
                {st === "ALL" ? "All Statuses" : st.replace("_", " ")}
              </button>
            ))}
          </div>

          <div className="view-mode-toggle">
            {["ALL", "P1", "P2", "P3"].map((pr) => (
              <button
                key={pr}
                className={`toggle-option ${priorityFilter === pr ? "selected" : ""}`}
                onClick={() => { setPriorityFilter(pr); setPage(0); }}
              >
                {pr === "ALL" ? "All Priorities" : pr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tickets Triage Table */}
      <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>Prioritized Customer Service &amp; RMA Queue</h3>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Showing {tickets.length > 0 ? page * 25 + 1 : 0} – {Math.min((page + 1) * 25, totalElements)} of {totalElements.toLocaleString()} cases
            </span>
          </div>

          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
              <ChevronLeft size={13} /><span>Prev</span>
            </button>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>
              Page {page + 1} / {Math.max(1, totalPages)}
            </span>
            <button className="pagination-btn" disabled={page >= totalPages - 1 || loading} onClick={() => setPage((p) => p + 1)}>
              <span>Next</span><ChevronRight size={13} />
            </button>
          </div>
        </div>

        {loading && tickets.length === 0 ? (
          <TableSkeleton rows={8} columns={8} />
        ) : (
        <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
          <table className="enterprise-data-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Priority / SLA</th>
                <th>Customer</th>
                <th>Segment</th>
                <th style={{ textAlign: "right" }}>Refund Exposure</th>
                <th>Assigned Owner</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.ticketId} style={{ cursor: "pointer" }} onClick={() => openTicketModal(t)}>
                  <td><span className="code-identifier">{t.ticketId}</span></td>
                  <td>
                    <span className={`badge-tag ${getPriorityBadge(t.priority)}`}>{t.priority}</span>
                    <span style={{ marginLeft: "6px", fontSize: "11px", color: "var(--text-muted)" }}>{t.slaHours}h</span>
                  </td>
                  <td>
                    <strong style={{ display: "block" }}>{t.cid}</strong>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{t.country} · Churn {Math.round((t.churnProb || 0) * 100)}%</span>
                  </td>
                  <td><span className="segment-chip">{t.segment}</span></td>
                  <td style={{ textAlign: "right", color: "var(--danger)", fontWeight: 700 }}>
                    <span className="currency-num">{currFmt.format(t.refundValue)}</span>
                  </td>
                  <td>{t.owner}</td>
                  <td>
                    <span className={`badge-tag ${getStatusBadge(t.status)}`}>{t.status}</span>
                  </td>
                  <td>
                    <button
                      className="dispatch-action-tag"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTicketModal(t);
                      }}
                    >
                      Resolve Case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}

        <div className="pagination-bar">
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            Page {page + 1} of {Math.max(1, totalPages)} ({totalElements.toLocaleString()} cases)
          </span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page === 0 || loading} onClick={() => setPage(0)}>First</button>
            <button className="pagination-btn" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(p - 1, 0))}>Prev</button>
            <button className="pagination-btn" disabled={page >= totalPages - 1 || loading} onClick={() => setPage((p) => p + 1)}>Next</button>
            <button className="pagination-btn" disabled={page >= totalPages - 1 || loading} onClick={() => setPage(totalPages - 1)}>Last</button>
          </div>
        </div>
      </div>

      {/* Ticket Resolution Modal */}
      {selectedTicket && (
        <div className="dossier-overlay" onClick={() => setSelectedTicket(null)}>
          <div className="dossier-dialog" style={{ maxWidth: "600px" }} onClick={(e) => e.stopPropagation()}>
            <div className="dossier-header">
              <div>
                <span className="eyebrow-badge">SERVICE CASE · {selectedTicket.priority}</span>
                <h2 style={{ fontFamily: "var(--font-mono)", fontSize: "19px" }}>{selectedTicket.ticketId}</h2>
                <p>Account: <b>{selectedTicket.cid}</b> ({selectedTicket.segment}) · Logged: {selectedTicket.formattedDate}</p>
              </div>
              <button className="dossier-close-btn" onClick={() => setSelectedTicket(null)}>✕</button>
            </div>

            <div className="dossier-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
              <div className="dossier-stat">
                <span className="stat-sublabel">Refund Exposure</span>
                <span className="stat-highlight" style={{ fontSize: "16px", color: "var(--danger)" }}>
                  {currFmt.format(selectedTicket.refundValue)}
                </span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Churn Risk Score</span>
                <span className="stat-highlight" style={{ fontSize: "16px" }}>
                  {Math.round((selectedTicket.churnProb || 0) * 100)}%
                </span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Response SLA</span>
                <span className="stat-highlight" style={{ fontSize: "16px", color: "var(--primary)" }}>
                  {selectedTicket.slaHours} Hours
                </span>
              </div>
            </div>

            <div className="dossier-action-section">
              <div className="action-rule-header">
                <strong>Update Case State (HBase: srm_service_ticket)</strong>
                <span className="badge-tag info">Atomic HBase Put</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px", marginBottom: "10px" }}>
                <div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "3px" }}>Case Status</span>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    style={{ width: "100%", padding: "7px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="ESCALATED">ESCALATED (SLA CRITICAL)</option>
                    <option value="RESOLVED">RESOLVED &amp; CLOSED</option>
                  </select>
                </div>
                <div>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "3px" }}>Assigned Owner</span>
                  <select
                    value={editOwner}
                    onChange={(e) => setEditOwner(e.target.value)}
                    style={{ width: "100%", padding: "7px 8px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                  >
                    {TEAM_OWNERS.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={editResolution}
                onChange={(e) => setEditResolution(e.target.value)}
                placeholder="Resolution summary or disposition note..."
                style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px", marginBottom: "10px" }}
              />

              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-main)", cursor: "pointer", marginBottom: "14px" }}>
                <input
                  type="checkbox"
                  checked={issueCredit}
                  onChange={(e) => setIssueCredit(e.target.checked)}
                />
                <span>Simultaneously dispatch <b>M002 Win-Back Save Credit</b> to {selectedTicket.cid} in HBase <code>crm_interaction</code></span>
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button className="secondary-button" onClick={() => setSelectedTicket(null)}>Cancel</button>
                <button className="action-btn-primary" onClick={handleSaveTicket} disabled={saving}>
                  <Send size={13} />
                  <span>{saving ? "Saving..." : "Commit Case Update"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
