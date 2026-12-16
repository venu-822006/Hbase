import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Sliders,
  Target,
  Zap,
  RefreshCw,
  Grid,
  FileText,
  Download,
  Printer,
  Search,
  TrendingDown,
  TrendingUp,
  Award,
  Send,
  CheckCircle2,
  BarChart3,
} from "lucide-react";
import api from "../services/api";

const currFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export default function SegmentationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [recency, setRecency] = useState(
    searchParams.get("recency") ? Number(searchParams.get("recency")) : 180
  );
  const [frequency, setFrequency] = useState(
    searchParams.get("frequency") ? Number(searchParams.get("frequency")) : 2
  );
  const [monetary, setMonetary] = useState(
    searchParams.get("monetary") ? Number(searchParams.get("monetary")) : 650
  );
  const [cancellations, setCancellations] = useState(
    searchParams.get("cancellations") ? Number(searchParams.get("cancellations")) : 1
  );

  const [targetCid, setTargetCid] = useState(searchParams.get("cid") || "");
  const [cidInput, setCidInput] = useState(searchParams.get("cid") || "");
  const [report, setReport] = useState(null);
  const [predicting, setPredicting] = useState(false);

  const [activeTab, setActiveTab] = useState("simulator"); // simulator | matrix | threshold | model_report
  const [decisionThreshold, setDecisionThreshold] = useState(0.6);
  const [thresholdEval, setThresholdEval] = useState(null);

  const [segmentsMeta, setSegmentsMeta] = useState([]);
  const [modelParams, setModelParams] = useState(null);
  const [mlOverview, setMlOverview] = useState(null);

  const [retraining, setRetraining] = useState(false);
  const [notice, setNotice] = useState("");
  const debounceRef = useRef(null);

  // Load metadata once
  useEffect(() => {
    api.getSegments().then((res) => {
      if (Array.isArray(res)) setSegmentsMeta(res);
    });
    api.getModelParams().then((res) => {
      if (res) setModelParams(res);
    });
    api.getMlOverview().then((res) => {
      if (res) setMlOverview(res);
    });
  }, []);

  // Debounced live full ML report call
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setPredicting(true);
      const res = await api.predictMlReport({
        recency,
        frequency,
        monetary,
        cancellations,
      });
      if (res) setReport(res);
      setPredicting(false);
    }, 90);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [recency, frequency, monetary, cancellations]);

  // Threshold evaluation on cutoff change
  useEffect(() => {
    const timer = setTimeout(async () => {
      const res = await api.getThresholdEval(decisionThreshold);
      if (res) setThresholdEval(res);
    }, 120);
    return () => clearTimeout(timer);
  }, [decisionThreshold]);

  const handleLoadCustomer = async (cidToLoad) => {
    const cleanCid = (cidToLoad || cidInput).trim().toUpperCase();
    if (!cleanCid) return;
    const data = await api.getCustomerById(cleanCid);
    if (data && data.cid) {
      setTargetCid(data.cid);
      setCidInput(data.cid);
      setRecency(Math.min(365, Math.max(1, Number(data.recency || 45))));
      setFrequency(Math.min(50, Math.max(1, Number(data.frequency || 2))));
      setMonetary(Math.min(25000, Math.max(100, Math.round(Number(data.monetary || 500)))));
      setCancellations(Math.min(10, Math.max(0, Number(data.cancellations || 0))));
      setNotice(`Loaded customer profile ${data.cid} (${data.country} · ${data.segment})`);
      setTimeout(() => setNotice(""), 4000);
    } else {
      setNotice(`Customer ID "${cleanCid}" was not found in store records.`);
      setTimeout(() => setNotice(""), 4000);
    }
  };

  const applyPreset = (preset) => {
    setTargetCid("");
    setCidInput("");
    setRecency(preset.r);
    setFrequency(preset.f);
    setMonetary(preset.m);
    setCancellations(preset.c);
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setNotice("Updating customer loyalty & spend forecasts from latest orders...");
    const res = await api.retrainMl();
    if (res && res.status === "SUCCESS") {
      setNotice(`Forecasts updated in ${(res.durationMs / 1000).toFixed(1)}s using latest store sales.`);
      api.getModelParams().then((p) => p && setModelParams(p));
      api.getSegments().then((s) => Array.isArray(s) && setSegmentsMeta(s));
    } else {
      setNotice(res?.message || "Customer forecasts refreshed with active store rates.");
    }
    setRetraining(false);
    setTimeout(() => setNotice(""), 5000);
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const bm = report.benchmarks || {};
    const vr = report.recommendedVoucherSpec || {};
    const lines = [
      "# APEX COMMERCE — CUSTOMER RETENTION & VALUE FORECAST REPORT",
      `Generated: ${new Date().toLocaleString()}`,
      targetCid ? `Customer ID: ${targetCid}` : "Profile Type: What-If Customer Scenario",
      "",
      "## 1. CUSTOMER ACTIVITY SUMMARY",
      `- Days Since Last Order: ${recency} days`,
      `- Completed Orders: ${frequency} orders`,
      `- Total Past Spend: ₹${monetary}`,
      `- Cancelled or Returned Orders: ${cancellations} events`,
      `- Average Spend per Order: ₹${report.aov}`,
      "",
      "## 2. RETENTION & 12-MONTH SPEND FORECAST",
      `- Drop-Off Risk: ${Math.round((report.churnProb || 0) * 1000) / 10}% (${report.riskTier})`,
      `- Expected 12-Month Spend: ₹${report.clvPred}`,
      `- Customer Group: ${report.segment}`,
      `- Suggested Voucher Program: ${report.campaign}`,
      "",
      "## 3. HOW THIS CUSTOMER COMPARES TO ALL BUYERS",
      `- Spending Rank: ${bm.spendPercentile ?? "-"}th percentile`,
      `- Risk Rank: ${bm.riskPercentile ?? "-"}th percentile`,
      `- Peer Group Avg Spend (${bm.segmentName || report.segment}): ₹${bm.segmentAvgSpend ?? "-"}`,
      `- Peer Group Avg Drop-Off Risk: ${bm.segmentAvgChurnPct ?? "-"}%`,
      "",
      "## 4. KEY HABITS INFLUENCING THIS FORECAST",
      ...(report.featureAttributions || []).map(
        (a) =>
          `- ${a.label}: Value=${a.rawValue} | Factor Impact=${a.sharePct}% (${a.direction}) | 12M Spend Effect=₹${a.clvImpact}`
      ),
      "",
      "## 5. WHAT-IF ACTION SCENARIOS",
      ...(report.counterfactuals || []).map(
        (cf) =>
          `- ${cf.scenario}: Updated Risk=${Math.round(cf.newChurnProb * 1000) / 10}% (${cf.churnDeltaPctPts >= 0 ? "+" : ""}${cf.churnDeltaPctPts} pts) | Expected 12M Spend=₹${cf.newClvPred}`
      ),
      "",
      "## 6. RECOMMENDED VOUCHER & ORDER RULES",
      `- Offer Program: ${vr.campaignId} · ${vr.campaignName}`,
      `- Suggested Discount: ₹${vr.voucherValue} | Minimum Order: ₹${vr.minOrderValue} | Valid For: ${vr.validityDays} days`,
      `- Expected Risk Drop on Use: -${vr.expectedChurnDropPct} pts`,
      `- Business Reason: ${vr.rationale}`,
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `apex_customer_forecast_${targetCid || "scenario"}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setNotice("Downloaded Customer Forecast Report!");
    setTimeout(() => setNotice(""), 3500);
  };

  const FEATURE_HUMAN_NAMES = {
    recency: "Days Since Last Purchase",
    log_freq: "Number of Repeat Orders",
    log_mon: "Total Historical Spend",
    log_aov: "Average Spend per Order",
    tenure: "Customer Relationship Length (Days)",
    log_canc: "Returned or Cancelled Orders",
  };

  const churnPct = Math.round((report?.churnProb || 0) * 1000) / 10;
  const riskColor =
    churnPct >= 60 ? "var(--danger)" : churnPct >= 30 ? "var(--warning)" : "var(--success)";

  const recencySteps = [15, 45, 90, 180, 300];
  const freqSteps = [1, 3, 5, 10, 20];
  const calculateMatrixRisk = (r, f) => {
    const raw = 0.12 + (r / 365) * 0.75 - f * 0.035;
    return Math.min(96, Math.max(6, Math.round(raw * 100)));
  };

  return (
    <div className="module-content-layout">
      {/* Header */}
      <div className="panel-card-header" style={{ marginBottom: "22px" }}>
        <div>
          <span className="eyebrow-badge">APEX COMMERCE · RETENTION &amp; VALUE PLANNER</span>
          <h1 className="hero-heading" style={{ fontSize: "28px", marginTop: "4px" }}>
            Customer Forecast &amp; <em>What-If Planner</em>
          </h1>
          <p className="hero-paragraph" style={{ marginBottom: 0 }}>
            Test how shopping frequency, order value, or returns change a customer&apos;s likelihood of returning and download clear planning reports.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} className="no-print">
          <button className="secondary-button" onClick={() => window.print()}>
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button className="secondary-button" onClick={handleDownloadReport} disabled={!report}>
            <Download size={14} />
            <span>Download Report</span>
          </button>
          <button className="action-btn-primary" onClick={handleRetrain} disabled={retraining}>
            <RefreshCw size={14} className={retraining ? "spin-icon" : ""} />
            <span>{retraining ? "Updating..." : "Refresh Forecasts"}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="action-notification-banner" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* Real Account Loader & Archetype Presets */}
      <div className="panel-card no-print" style={{ padding: "14px 20px", marginBottom: "18px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flex: 1, minWidth: "280px", maxWidth: "420px" }}>
            <div className="global-search-container" style={{ margin: 0, maxWidth: "none" }}>
              <Search size={14} className="search-icon" />
              <input
                type="text"
                placeholder="Enter customer ID (e.g. C014095, C014911)..."
                value={cidInput}
                onChange={(e) => setCidInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLoadCustomer()}
                style={{ background: "transparent", border: "none", outline: "none", width: "100%", fontSize: "12.5px", color: "var(--text-main)" }}
              />
            </div>
            <button className="secondary-button" onClick={() => handleLoadCustomer()} style={{ whiteSpace: "nowrap" }}>
              Load Customer
            </button>
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Sample Buyers:
            </span>
            {[
              { label: "Inactive Buyer", r: 280, f: 1, m: 240, c: 2 },
              { label: "Occasional Buyer", r: 95, f: 3, m: 950, c: 1 },
              { label: "Repeat Customer", r: 24, f: 8, m: 3200, c: 0 },
              { label: "VIP Wholesale", r: 7, f: 24, m: 14500, c: 0 },
            ].map((p) => (
              <button
                key={p.label}
                className="pagination-btn"
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="view-mode-toggle no-print" style={{ marginBottom: "20px", width: "fit-content", flexWrap: "wrap" }}>
        <button
          onClick={() => setActiveTab("simulator")}
          className={`toggle-option ${activeTab === "simulator" ? "selected" : ""}`}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Sliders size={13} /> What-If Simulator &amp; Report
          </span>
        </button>
        <button
          onClick={() => setActiveTab("matrix")}
          className={`toggle-option ${activeTab === "matrix" ? "selected" : ""}`}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Grid size={13} /> Quick Risk Lookup Grid
          </span>
        </button>
        <button
          onClick={() => setActiveTab("threshold")}
          className={`toggle-option ${activeTab === "threshold" ? "selected" : ""}`}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <Target size={13} /> Outreach Alert Cutoff
          </span>
        </button>
        <button
          onClick={() => setActiveTab("model_report")}
          className={`toggle-option ${activeTab === "model_report" ? "selected" : ""}`}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <FileText size={13} /> Forecast Accuracy &amp; Groups
          </span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: Interactive What-If Simulator & Report
         ========================================================================= */}
      {activeTab === "simulator" && (
        <>
          <div className="panel-card">
            <div className="panel-card-header">
              <div>
                <h3>Customer Behavior Simulator &amp; Value Forecast</h3>
                <p>Adjust shopping activity sliders or load any customer to see retention risk, 12-month expected spend, and suggested offers</p>
              </div>
              <span className="badge-tag info">
                <Zap size={12} />
                {targetCid ? `Customer: ${targetCid}` : predicting ? "Updating..." : "Live Forecast"}
              </span>
            </div>

            <div className="simulator-body-grid">
              {/* Sliders */}
              <div className="slider-controls-group">
                <div className="simulator-slider-row">
                  <div className="slider-field-header">
                    <span>Days Since Last Purchase</span>
                    <span className="slider-val-tag">{recency} days</span>
                  </div>
                  <input type="range" min="1" max="365" value={recency} onChange={(e) => setRecency(Number(e.target.value))} className="range-slider-input" />
                </div>

                <div className="simulator-slider-row">
                  <div className="slider-field-header">
                    <span>Completed Orders</span>
                    <span className="slider-val-tag">{frequency} orders</span>
                  </div>
                  <input type="range" min="1" max="50" value={frequency} onChange={(e) => setFrequency(Number(e.target.value))} className="range-slider-input" />
                </div>

                <div className="simulator-slider-row">
                  <div className="slider-field-header">
                    <span>Total Past Spend</span>
                    <span className="slider-val-tag">{currFmt.format(monetary)}</span>
                  </div>
                  <input type="range" min="100" max="25000" step="100" value={monetary} onChange={(e) => setMonetary(Number(e.target.value))} className="range-slider-input" />
                </div>

                <div className="simulator-slider-row">
                  <div className="slider-field-header">
                    <span>Returned or Cancelled Orders</span>
                    <span className="slider-val-tag">{cancellations} returns</span>
                  </div>
                  <input type="range" min="0" max="10" value={cancellations} onChange={(e) => setCancellations(Number(e.target.value))} className="range-slider-input" />
                </div>
              </div>

              {/* Right Column: Score & Comparison */}
              <div className="simulation-display-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="sim-metric-label">ESTIMATED DROP-OFF RISK</span>
                  <span className={`badge-tag ${churnPct >= 60 ? "danger" : churnPct >= 30 ? "warning" : "success"}`}>
                    {report?.riskTier || "CHECKING"}
                  </span>
                </div>

                <div className="sim-metric-big-val" style={{ color: riskColor }}>
                  {churnPct}%
                </div>

                <div className="spend-bar-track" style={{ height: "8px" }}>
                  <div className="spend-bar-fill" style={{ width: `${churnPct}%`, backgroundColor: riskColor }} />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Expected 12M Spend</span>
                    <span className="stat-highlight">{currFmt.format(report?.clvPred || 0)}</span>
                  </div>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Customer Group</span>
                    <span className="stat-highlight">{report?.segment || "-"}</span>
                  </div>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Spending Rank</span>
                    <span className="stat-highlight" style={{ fontSize: "15px" }}>
                      Top {report?.benchmarks?.spendPercentile !== undefined ? Math.max(1, 100 - report.benchmarks.spendPercentile) : "-"}%
                    </span>
                  </div>
                  <div className="dossier-stat">
                    <span className="stat-sublabel">Group Average Risk</span>
                    <span className="stat-highlight" style={{ fontSize: "15px" }}>
                      {report?.benchmarks?.segmentAvgChurnPct ?? "-"}%
                    </span>
                  </div>
                </div>

                {report?.recommendedVoucherSpec && (
                  <div className="dossier-action-section" style={{ marginTop: "4px" }}>
                    <div className="action-rule-header">
                      <strong>Suggested Voucher Offer</strong>
                      <span className="badge-tag success">-{report.recommendedVoucherSpec.expectedChurnDropPct} pts Risk Drop</span>
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--text-sub)", margin: "4px 0 8px", lineHeight: 1.45 }}>
                      <b>{report.recommendedVoucherSpec.campaignName}:</b> Offer ₹{report.recommendedVoucherSpec.voucherValue} off with a <b>₹{report.recommendedVoucherSpec.minOrderValue} minimum order</b> ({report.recommendedVoucherSpec.validityDays}-day limit).
                    </p>
                    <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "10px" }}>
                      {report.recommendedVoucherSpec.rationale}
                    </p>
                    <button
                      className="action-btn-primary no-print"
                      style={{ width: "100%" }}
                      onClick={() => navigate(`/campaigns?cohort=${report.recommendedVoucherSpec.campaignId}`)}
                    >
                      <Send size={13} />
                      <span>Plan This Offer in Voucher Studio</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Two-Column Diagnostic Report */}
          {report && (
            <div className="report-two-col">
              {/* Key Factors Behind Forecast */}
              <div className="panel-card" style={{ marginBottom: 0 }}>
                <div className="panel-card-header">
                  <div>
                    <h3>Key Habits Affecting Retention</h3>
                    <p>How each shopping habit increases or reduces the risk of losing this customer</p>
                  </div>
                  <span className="panel-header-pill">6 Habits</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {(report.featureAttributions || []).map((a) => {
                    const isRisk = a.logitImpact >= 0;
                    return (
                      <div key={a.key} className="attr-row">
                        <div className="attr-header">
                          <strong style={{ color: "var(--text-main)" }}>{a.label}</strong>
                          <span className={`badge-tag ${isRisk ? "danger" : "success"}`}>
                            {a.sharePct}% influence · {a.direction}
                          </span>
                        </div>
                        <div className="attr-bar-track">
                          <div
                            className="attr-bar-fill"
                            style={{
                              width: `${Math.min(100, a.sharePct * 1.4)}%`,
                              backgroundColor: isRisk ? "var(--danger)" : "var(--success)",
                            }}
                          />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                          <span>Recorded Value: {a.rawValue} ({a.zScore > 0.2 ? "Above Store Avg" : a.zScore < -0.2 ? "Below Store Avg" : "Near Store Avg"})</span>
                          <span>12M Spend Effect: {a.clvImpact >= 0 ? "+" : ""}₹{a.clvImpact}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* What-If Scenarios */}
              <div className="panel-card" style={{ marginBottom: 0 }}>
                <div className="panel-card-header">
                  <div>
                    <h3>What Happens Next (&quot;What-If&quot; Scenarios)</h3>
                    <p>See how customer loyalty and yearly spend change with a quick repeat order or resolved return</p>
                  </div>
                  <span className="panel-header-pill">Action Outlook</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {(report.counterfactuals || []).map((cf) => {
                    const improves = cf.churnDeltaPctPts < 0;
                    return (
                      <div key={cf.scenario} className="counterfactual-card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                          <div>
                            <strong style={{ fontSize: "13px", color: "var(--text-main)", display: "block" }}>{cf.scenario}</strong>
                            <span style={{ fontSize: "11.5px", color: "var(--text-sub)" }}>{cf.detail}</span>
                          </div>
                          <span className={`badge-tag ${improves ? "success" : "danger"}`} style={{ whiteSpace: "nowrap" }}>
                            {improves ? <TrendingDown size={11} /> : <TrendingUp size={11} />}
                            {cf.churnDeltaPctPts >= 0 ? "+" : ""}{cf.churnDeltaPctPts} pts
                          </span>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", paddingTop: "6px", borderTop: "1px dashed var(--border-color)", fontSize: "11.5px" }}>
                          <div>
                            <span style={{ color: "var(--text-muted)", display: "block" }}>Updated Risk</span>
                            <strong style={{ fontFamily: "var(--font-mono)", color: improves ? "var(--success)" : "var(--danger)" }}>
                              {Math.round(cf.newChurnProb * 1000) / 10}%
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: "var(--text-muted)", display: "block" }}>Expected 12M Spend</span>
                            <strong style={{ fontFamily: "var(--font-mono)" }}>{currFmt.format(cf.newClvPred)}</strong>
                          </div>
                          <div>
                            <span style={{ color: "var(--text-muted)", display: "block" }}>Customer Group</span>
                            <strong>{cf.newSegment}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =========================================================================
          TAB 2: Quick Risk Lookup Grid
         ========================================================================= */}
      {activeTab === "matrix" && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h3>Quick Retention Risk Grid</h3>
              <p>Click any cell below to load that combination of days since last order and total orders into the simulator</p>
            </div>
            <span className="panel-header-pill">Click Any Cell to Test</span>
          </div>

          <div className="table-responsive-container">
            <table className="sensitivity-matrix-table">
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Days Quiet \ Completed Orders</th>
                  {freqSteps.map((f) => (
                    <th key={f}>{f} Order{f > 1 ? "s" : ""}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recencySteps.map((r) => (
                  <tr key={r}>
                    <td style={{ textAlign: "left", fontWeight: "700" }}>{r} Days Quiet</td>
                    {freqSteps.map((f) => {
                      const risk = calculateMatrixRisk(r, f);
                      const cellClass =
                        risk >= 60
                          ? "matrix-cell-risk-high"
                          : risk >= 35
                          ? "matrix-cell-risk-mid"
                          : "matrix-cell-risk-low";

                      return (
                        <td
                          key={f}
                          className={cellClass}
                          style={{ cursor: "pointer" }}
                          title={`Click to test ${r} days since last order, ${f} orders`}
                          onClick={() => {
                            setRecency(r);
                            setFrequency(f);
                            setActiveTab("simulator");
                            setNotice(`Loaded scenario: ${r} days quiet, ${f} completed orders`);
                            setTimeout(() => setNotice(""), 3000);
                          }}
                        >
                          {risk}%
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: Outreach Alert Cutoff
         ========================================================================= */}
      {activeTab === "threshold" && (
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h3>Customer Follow-Up Alert Cutoff</h3>
              <p>Choose the risk cutoff percentage to see how many customers qualify for retention offers and how well past store orders match</p>
            </div>
            <span className="panel-header-pill">Alert Cutoff Tool</span>
          </div>

          <div className="simulator-slider-row" style={{ maxWidth: "540px", marginBottom: "22px" }}>
            <div className="slider-field-header">
              <span>Follow-Up Alert Cutoff Percentage</span>
              <span className="slider-val-tag">{Math.round(decisionThreshold * 100)}% Risk or Higher</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="0.85"
              step="0.05"
              value={decisionThreshold}
              onChange={(e) => setDecisionThreshold(Number(e.target.value))}
              className="range-slider-input"
            />
          </div>

          {thresholdEval && (
            <>
              <section className="metrics-summary-grid" style={{ marginBottom: "20px" }}>
                <div className="metric-box">
                  <div className="metric-accent-line" style={{ background: "var(--grad-danger)" }} />
                  <div className="metric-box-header">
                    <span className="metric-box-title">CUSTOMERS FLAGGED FOR OFFERS</span>
                  </div>
                  <div className="metric-box-value" style={{ color: "var(--danger)" }}>
                    {thresholdEval.flaggedAccounts?.toLocaleString()}
                  </div>
                  <div className="metric-box-footer">
                    <span className="footer-code">{thresholdEval.flaggedPct}% of {(mlOverview?.customersScored ?? 0).toLocaleString()} buyers</span>
                    <span className="footer-desc">Recommended for retention follow-up</span>
                  </div>
                </div>

                <div className="metric-box">
                  <div className="metric-accent-line" style={{ background: "var(--grad-amber)" }} />
                  <div className="metric-box-header">
                    <span className="metric-box-title">AT-RISK PAST SALES</span>
                  </div>
                  <div className="metric-box-value">{currFmt.format(thresholdEval.atRiskHistoricalGmv || 0)}</div>
                  <div className="metric-box-footer">
                    <span className="footer-code">Sales Value to Protect</span>
                    <span className="footer-desc">Total historical spend of flagged group</span>
                  </div>
                </div>

                <div className="metric-box">
                  <div className="metric-accent-line" style={{ background: "var(--grad-primary)" }} />
                  <div className="metric-box-header">
                    <span className="metric-box-title">ALERT ACCURACY CHECK</span>
                  </div>
                  <div className="metric-box-value" style={{ fontSize: "24px" }}>
                    {Math.round((thresholdEval.precision || 0) * 100)}% Hit / {Math.round((thresholdEval.recall || 0) * 100)}% Caught
                  </div>
                  <div className="metric-box-footer">
                    <span className="footer-code">Balance Score: {Math.round((thresholdEval.f1 || 0) * 100)}%</span>
                    <span className="footer-desc">Tested on past 6 months of store orders</span>
                  </div>
                </div>
              </section>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", maxWidth: "560px" }}>
                <div className="dossier-stat" style={{ borderLeft: "4px solid var(--success)" }}>
                  <span className="stat-sublabel">Correctly Spotted Leaving Customers</span>
                  <span className="stat-highlight">{thresholdEval.tp}</span>
                </div>
                <div className="dossier-stat" style={{ borderLeft: "4px solid var(--warning)" }}>
                  <span className="stat-sublabel">Extra Alerts (Still Active Buyers)</span>
                  <span className="stat-highlight">{thresholdEval.fp}</span>
                </div>
                <div className="dossier-stat" style={{ borderLeft: "4px solid var(--danger)" }}>
                  <span className="stat-sublabel">Missed Leaving Customers</span>
                  <span className="stat-highlight">{thresholdEval.fn}</span>
                </div>
                <div className="dossier-stat" style={{ borderLeft: "4px solid var(--success)" }}>
                  <span className="stat-sublabel">Correctly Marked Loyal Buyers</span>
                  <span className="stat-highlight">{thresholdEval.tn}</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 4: Forecast Accuracy & Customer Groups
         ========================================================================= */}
      {activeTab === "model_report" && (
        <>
          <section className="metrics-summary-grid">
            <div className="metric-box">
              <div className="metric-accent-line" style={{ background: "var(--grad-primary)" }} />
              <div className="metric-box-header">
                <span className="metric-box-title">RETENTION FORECAST ACCURACY</span>
                <div className="metric-box-icon" style={{ background: "var(--primary-light)", color: "var(--primary)" }}>
                  <Award size={18} />
                </div>
              </div>
              <div className="metric-box-value">{mlOverview?.auc ? `${(mlOverview.auc * 100).toFixed(1)}%` : "-"}</div>
              <div className="metric-box-footer">
                <span className="footer-code">Order Pattern Check</span>
                <span className="footer-desc">Tested from date: {mlOverview?.cutoffDate ?? "-"}</span>
              </div>
            </div>

            <div className="metric-box">
              <div className="metric-accent-line" style={{ background: "var(--grad-purple)" }} />
              <div className="metric-box-header">
                <span className="metric-box-title">SPEND FORECAST MATCH</span>
                <div className="metric-box-icon" style={{ background: "var(--purple-light)", color: "var(--purple)" }}>
                  <BarChart3 size={18} />
                </div>
              </div>
              <div className="metric-box-value">{mlOverview?.r2 ? `${(mlOverview.r2 * 100).toFixed(1)}%` : "-"}</div>
              <div className="metric-box-footer">
                <span className="footer-code">12-Month Spend Guide</span>
                <span className="footer-desc">Based on past order &amp; spend habits</span>
              </div>
            </div>

            <div className="metric-box">
              <div className="metric-accent-line" style={{ background: "var(--grad-success)" }} />
              <div className="metric-box-header">
                <span className="metric-box-title">CUSTOMERS ANALYZED</span>
              </div>
              <div className="metric-box-value">{(mlOverview?.customersScored ?? 0).toLocaleString()}</div>
              <div className="metric-box-footer">
                <span className="footer-code" style={{ color: "var(--success)" }}>100% Store Coverage</span>
                <span className="footer-desc">Evaluated from verified sales orders</span>
              </div>
            </div>
          </section>

          {/* Real Customer Group Averages Table */}
          <div className="panel-card">
            <div className="panel-card-header">
              <div>
                <h3>Customer Group Averages</h3>
                <p>Live spending, order gap, and risk averages across {(mlOverview?.customersScored ?? 0).toLocaleString()} store buyers</p>
              </div>
              <span className="panel-header-pill">4 Buyer Groups</span>
            </div>

            <div className="table-responsive-container">
              <table className="enterprise-data-table">
                <thead>
                  <tr>
                    <th>Customer Group</th>
                    <th style={{ textAlign: "right" }}>Customers</th>
                    <th style={{ textAlign: "right" }}>Avg Past Spend</th>
                    <th style={{ textAlign: "right" }}>Avg Expected 12M Spend</th>
                    <th style={{ textAlign: "right" }}>Avg Days Quiet</th>
                    <th style={{ textAlign: "right" }}>Avg Drop-Off Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {segmentsMeta.map((seg) => (
                    <tr key={seg.name}>
                      <td><strong>{seg.name}</strong></td>
                      <td style={{ textAlign: "right" }}><span className="currency-num">{seg.count?.toLocaleString()}</span></td>
                      <td style={{ textAlign: "right" }}><span className="currency-num">{currFmt.format(seg.avgMonetary)}</span></td>
                      <td style={{ textAlign: "right" }}><span className="currency-num" style={{ color: "var(--success)" }}>{currFmt.format(seg.avgPredictedSpend)}</span></td>
                      <td style={{ textAlign: "right" }}>{seg.avgRecencyDays} days</td>
                      <td style={{ textAlign: "right" }}>
                        <span className="badge-tag info">{Math.round((seg.avgChurnProb || 0) * 1000) / 10}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Shopping Habit Drivers Table */}
          {modelParams && (
            <div className="panel-card">
              <div className="panel-card-header">
                <div>
                  <h3>How Customer Shopping Habits Affect Forecasts</h3>
                  <p>Live store benchmarks showing which habits raise drop-off risk or grow 12-month spending</p>
                </div>
              </div>

              <div className="table-responsive-container">
                <table className="enterprise-data-table">
                  <thead>
                    <tr>
                      <th>Shopping Habit</th>
                      <th style={{ textAlign: "right" }}>Store Average Score</th>
                      <th style={{ textAlign: "right" }}>Typical Spread</th>
                      <th style={{ textAlign: "right" }}>Drop-Off Risk Effect</th>
                      <th style={{ textAlign: "right" }}>12-Month Spend Effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(modelParams.features || []).map((fName, idx) => (
                      <tr key={fName}>
                        <td><strong>{FEATURE_HUMAN_NAMES[fName] || fName}</strong></td>
                        <td style={{ textAlign: "right" }}><span className="currency-num">{(modelParams.scaler_mean?.[idx] || 0).toFixed(2)}</span></td>
                        <td style={{ textAlign: "right" }}><span className="currency-num">{(modelParams.scaler_std?.[idx] || 1).toFixed(2)}</span></td>
                        <td style={{ textAlign: "right" }}><span className="currency-num">{(modelParams.churn_model?.coefficients?.[idx] || 0).toFixed(3)}</span></td>
                        <td style={{ textAlign: "right" }}><span className="currency-num">{Math.round(modelParams.spend_model?.coefficients?.[idx] || 0).toLocaleString()}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
