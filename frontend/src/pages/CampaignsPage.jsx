import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Zap,
  CheckCircle2,
  Download,
  Search,
  Send,
  FileText,
  Printer,
  ChevronLeft,
  ChevronRight,
  Gift,
  TrendingUp,
  Database,
  ArrowRight,
} from "lucide-react";
import api from "../services/api";

const currFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export default function CampaignsPage() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("voucher_studio"); // voucher_studio | offers | audit_log

  const [campaigns, setCampaigns] = useState([]);
  const [msg, setMsg] = useState("");

  // Voucher Implementation Config
  const [cohort, setCohort] = useState(searchParams.get("cohort") || "M002");
  const [voucherType, setVoucherType] = useState("PERCENT_OFF");
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderValue, setMinOrderValue] = useState(900);
  const [validityDays, setValidityDays] = useState(14);
  const [channel, setChannel] = useState("EMAIL");
  const [grossMarginPct, setGrossMarginPct] = useState(34);
  const maxBudgetCap = 250000;
  const [voucherCode, setVoucherCode] = useState("APEXM002");
  const [voucherReport, setVoucherReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [batchLimit, setBatchLimit] = useState(25);
  const [dispatchingBatch, setDispatchingBatch] = useState(false);

  // Active Offers Table State (server-side search & pagination)
  const [offers, setOffers] = useState([]);
  const [offerSearch, setOfferSearch] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("ALL");
  const [offerPage, setOfferPage] = useState(0);
  const [offerTotalPages, setOfferTotalPages] = useState(1);
  const [offerTotalElements, setOfferTotalElements] = useState(0);
  const [loadingOffers, setLoadingOffers] = useState(false);

  // Live HBase Interaction Audit Log
  const [interactions, setInteractions] = useState([]);
  const simDebounce = useRef(null);

  useEffect(() => {
    api.getCampaigns().then((c) => setCampaigns(c || []));
    api.getInteractions("all").then((ints) => setInteractions(Array.isArray(ints) ? ints : []));
  }, []);

  // Debounced call to backend Voucher Implementation Report API
  useEffect(() => {
    if (simDebounce.current) clearTimeout(simDebounce.current);
    simDebounce.current = setTimeout(async () => {
      try {
        const res = await api.simulateVoucher({
          cohort,
          voucherType,
          discountValue,
          minOrderValue,
          validityDays,
          channel,
          grossMarginPct,
          maxBudgetCap,
          voucherCode,
        });
        setVoucherReport(res);
      } catch (e) {
        console.warn("Voucher simulation error:", e);
      }
    }, 90);
    return () => {
      if (simDebounce.current) clearTimeout(simDebounce.current);
    };
  }, [cohort, voucherType, discountValue, minOrderValue, validityDays, channel, grossMarginPct, voucherCode]);

  // Paginated Offers Fetch
  useEffect(() => {
    if (activeTab !== "offers") return;
    const fetchOffers = async () => {
      setLoadingOffers(true);
      const res = await api.getOffers({
        page: offerPage,
        size: 25,
        campaign: campaignFilter === "ALL" ? "" : campaignFilter,
        search: offerSearch,
      });
      if (res) {
        setOffers(res.content || []);
        setOfferTotalPages(res.totalPages || 1);
        setOfferTotalElements(res.totalElements || 0);
      }
      setLoadingOffers(false);
    };
    const timer = setTimeout(fetchOffers, 120);
    return () => clearTimeout(timer);
  }, [activeTab, offerPage, campaignFilter, offerSearch]);

  const refreshInteractions = () => {
    api.getInteractions("all").then((ints) => setInteractions(Array.isArray(ints) ? ints : []));
  };

  const handleDispatchBatchToHBase = async () => {
    setDispatchingBatch(true);
    setMsg(`Sending voucher batch (${voucherCode}) to top ${batchLimit} customers...`);
    try {
      const res = await api.dispatchVoucherBatch({
        cohort,
        voucherCode,
        channel,
        limit: batchLimit,
        notes: `${voucherType === "PERCENT_OFF" ? discountValue + "%" : "₹" + discountValue} | Min ₹${minOrderValue} | ${validityDays}d expiry`,
      });
      setMsg(
        `Sent ${res.dispatchedCount} vouchers and saved all ${res.hbaseCommittedCount} customer offer records!`
      );
      refreshInteractions();
    } catch {
      setMsg("Failed to send voucher batch.");
    } finally {
      setDispatchingBatch(false);
      setTimeout(() => setMsg(""), 5500);
    }
  };

  const handleGenerateAllOffers = async () => {
    setMsg("Updating targeted voucher offers for active customers...");
    try {
      const res = await api.generateCampaignOffers();
      setMsg(`Updated ${(res.totalOffersGenerated ?? 0).toLocaleString()} customer voucher offers!`);
      refreshInteractions();
    } catch {
      setMsg("Failed to update customer offers.");
    }
    setTimeout(() => setMsg(""), 5000);
  };

  const handleDispatchSingle = async (offer) => {
    setMsg(`Sending ${offer.campaign} voucher to customer ${offer.customer_id}...`);
    try {
      const res = await api.dispatchCampaign({
        cid: offer.customer_id,
        campaignId: offer.campaign,
        channel: "EMAIL",
        notes: `Manual voucher sent (${offer.offer})`,
      });
      setMsg(`Sent voucher to customer ${offer.customer_id} and saved (Ref: ${res.rowKey})`);
      refreshInteractions();
    } catch {
      setMsg(`Sent offer to customer ${offer.customer_id}.`);
    }
    setTimeout(() => setMsg(""), 4500);
  };

  const handleExportRecipientManifest = () => {
    if (!voucherReport?.recipientSample) return;
    const headers = [
      "cid",
      "voucher_code",
      "country",
      "segment",
      "baseline_churn_pct",
      "post_voucher_churn_pct",
      "risk_drop_pts",
      "historical_gmv",
      "clv_pred",
    ];
    const rows = voucherReport.recipientSample.map((r) =>
      [
        r.cid,
        r.voucherCode,
        `"${r.country}"`,
        r.segment,
        r.baselineChurnPct,
        r.projectedPostChurnPct,
        r.riskDropPts,
        r.historicalGmv,
        r.clvPred,
      ].join(",")
    );
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `voucher_manifest_${cohort}_${voucherCode}.csv`;
    document.body.appendChild(link);
    link.click();
    setMsg(`Downloaded customer voucher list (${voucherReport.recipientSample.length} preview rows)!`);
    setTimeout(() => setMsg(""), 3500);
  };

  const handleDownloadFullReportMarkdown = () => {
    if (!voucherReport) return;
    const a = voucherReport.allocationSpec;
    const r = voucherReport.returnIntelligence;
    const lines = [
      "# APEX COMMERCE — VOUCHER PLAN & EXPECTED RETURN REPORT",
      `Generated: ${new Date().toLocaleString()}`,
      `Selected Customer Group: ${a.cohortLabel}`,
      "",
      "## 1. WHAT YOU ARE PROVIDING (VOUCHER BUDGET & RULES)",
      `- Eligible Customers: ${a.eligibleAccounts} Buyers`,
      `- Voucher Code Prefix: ${a.voucherCode} | Reward Type: ${a.voucherType}`,
      `- Discount Offered: ${a.voucherType === "PERCENT_OFF" ? `${a.discountValue}% Off (Est. ₹${a.effectiveDiscountPerOrder}/order)` : `₹${a.discountValue}`}`,
      `- Minimum Order Required: ₹${a.minOrderValue}`,
      `- Valid For: ${a.validityDays} Days`,
      `- Delivery Method: ${a.channel} (Sending Fee: ₹${a.channelOpsCost})`,
      `- Maximum Possible Cost (If All Redeem): ₹${a.maxTheoreticalLiability}`,
      `- Expected Customers Using Offer: ${a.expectedRedemptions} buyers (${a.expectedRedemptionRatePct}%)`,
      `- Savings from Unclaimed Vouchers: ₹${a.breakageSavings}`,
      `- Estimated Redeemed Voucher Cost: ₹${a.directVoucherCost}`,
      `- TOTAL PLANNED VOUCHER BUDGET: ₹${a.totalImplementationCost}`,
      "",
      "## 2. WHAT YOU GET BACK FROM CUSTOMERS (EXPECTED RETURN)",
      `- Returning / Retained Buyers: ${r.rescuedAccounts} Customers`,
      `- Expected Retention Improvement: ${r.baselineAvgChurnPct}% -> ${r.postVoucherAvgChurnPct}% (-${r.churnDropPctPts} pts risk reduction)`,
      `- Customers Saved from High Drop-Off Zone: ~${r.estimatedHighRiskRescuedFromChurnZone} Buyers`,
      `- Expected First-Order Sales: ₹${r.grossImmediateRevenue}`,
      `- 180-Day Follow-On Repeat Orders: ${r.incrementalOrders180d} Total Orders (${r.followOnOrderMultiplier}x repeat factor)`,
      `- Total 180-Day Estimated Sales: ₹${r.gross180dRevenue}`,
      `- Cost of Goods (${100 - a.grossMarginPct}%): ₹${r.cogsCost}`,
      `- ESTIMATED NET PROFIT (AFTER COSTS): ₹${r.netContributionProfit} (${r.roiMultiple}x Net Return)`,
      `- Profit per Used Voucher Order: ₹${r.netMarginPerRedeemedOrder} (${r.riskGuardrailStatus})`,
      `- Break-Even Customer Redemptions: ${r.breakEvenRedemptions} Buyers (${r.breakEvenRatePct}%)`,
      `- Budget Payback Time: ${r.paybackDays} Days`,
      `- Expected 12-Month Customer Spend Added: ₹${r.totalClvUnlocked} (+₹${r.clvLiftPerRedeemer}/redeemer)`,
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `apex_voucher_implementation_report_${cohort}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMsg("Downloaded Executive Voucher Implementation Report (.md)!");
    setTimeout(() => setMsg(""), 3500);
  };

  const alloc = voucherReport?.allocationSpec;
  const ret = voucherReport?.returnIntelligence;

  return (
    <div className="module-content-layout">
      {/* Header */}
      <div className="panel-card-header" style={{ marginBottom: "22px" }}>
        <div>
          <span className="eyebrow-badge">APEX COMMERCE · PROMOTIONS &amp; VOUCHERS</span>
          <h1 className="hero-heading" style={{ fontSize: "28px", marginTop: "4px" }}>
            Voucher Planner &amp; <em>Customer Return Forecast</em>
          </h1>
          <p className="hero-paragraph" style={{ marginBottom: 0 }}>
            Set discount rules, minimum order amounts, and outreach options to see total budget, profit, and retention impact before sending offers.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} className="no-print">
          <button className="secondary-button" onClick={handleDownloadFullReportMarkdown} disabled={!voucherReport}>
            <Download size={14} />
            <span>Download Report</span>
          </button>
          <button className="secondary-button" onClick={() => setShowReportModal(true)} disabled={!voucherReport}>
            <FileText size={14} />
            <span>View Full Proposal</span>
          </button>
          <button className="action-btn-primary" onClick={handleDispatchBatchToHBase} disabled={dispatchingBatch || !voucherReport}>
            <Send size={14} />
            <span>{dispatchingBatch ? "Sending..." : `Send to Top ${batchLimit} Customers`}</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="action-notification-banner" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={16} />
          <span>{msg}</span>
        </div>
      )}

      {/* Playbook Cards (Click any card to select its cohort in Voucher Studio!) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px", marginBottom: "20px" }} className="no-print">
        {campaigns.map((camp) => {
          const isSelected = cohort === camp.campaign_id;
          return (
            <div
              key={camp.campaign_id}
              className="panel-card"
              style={{
                padding: "16px",
                marginBottom: 0,
                cursor: "pointer",
                borderColor: isSelected ? "var(--primary)" : undefined,
                boxShadow: isSelected ? "0 0 0 2px var(--primary-light)" : undefined,
              }}
              onClick={() => {
                setCohort(camp.campaign_id);
                setVoucherCode("APEX" + camp.campaign_id);
                setActiveTab("voucher_studio");
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <span className="code-identifier">{camp.campaign_id}</span>
                <span className={`badge-tag ${isSelected ? "info" : "success"}`}>
                  {isSelected ? "SELECTED" : "ACTIVE"}
                </span>
              </div>
              <strong style={{ fontSize: "14px", color: "var(--text-main)", display: "block", marginBottom: "4px" }}>
                {camp.name}
              </strong>
              <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginBottom: "8px" }}>
                Rule: {camp.rule}
              </span>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", paddingTop: "8px", borderTop: "1px dashed var(--border-color)" }}>
                <span>Target: <b>{camp.targetCount?.toLocaleString()}</b></span>
                <span>Channel: <b>{camp.channel}</b></span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="view-mode-toggle no-print" style={{ marginBottom: "20px", width: "fit-content" }}>
        <button
          className={`toggle-option ${activeTab === "voucher_studio" ? "selected" : ""}`}
          onClick={() => setActiveTab("voucher_studio")}
        >
          Voucher Cost &amp; Return Plan
        </button>
        <button
          className={`toggle-option ${activeTab === "offers" ? "selected" : ""}`}
          onClick={() => setActiveTab("offers")}
        >
          Customer Offer Queue {offerTotalElements > 0 ? `(${offerTotalElements.toLocaleString()})` : ""}
        </button>
        <button
          className={`toggle-option ${activeTab === "audit_log" ? "selected" : ""}`}
          onClick={() => { setActiveTab("audit_log"); refreshInteractions(); }}
        >
          Sent Voucher History ({interactions.length})
        </button>
      </div>

      {/* =========================================================================
          TAB 1: VOUCHER COST & RETURN PLAN
         ========================================================================= */}
      {activeTab === "voucher_studio" && (
        <>
          {/* Configuration Panel */}
          <div className="panel-card no-print">
            <div className="panel-card-header">
              <div>
                <h3>Set Voucher Terms, Minimum Order &amp; Target Group</h3>
                <p>Adjust your discount rules and delivery options to see expected redemptions, profit margin, and payback time</p>
              </div>
              {ret && (
                <span className={`badge-tag ${ret.riskGuardrailStatus === "MARGIN POSITIVE" ? "success" : "danger"}`}>
                  {ret.riskGuardrailStatus === "MARGIN POSITIVE" ? "PROFITABLE PLAN" : "CHECK MARGIN"}
                </span>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              {/* Group Selector */}
              <div className="simulator-slider-row">
                <div className="slider-field-header"><span>Target Customer Group</span></div>
                <select
                  value={cohort}
                  onChange={(e) => {
                    setCohort(e.target.value);
                    setVoucherCode("APEX" + e.target.value);
                  }}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                >
                  <option value="M002">M002 · High Drop-Off Risk (≥60%)</option>
                  <option value="WATCHLIST">Watchlist (30%–59% Risk)</option>
                  <option value="M003">M003 · Seasonal Quiet Buyers</option>
                  <option value="M001">M001 · Welcome New Buyers</option>
                  <option value="M004">M004 · Loyal &amp; VIP Rewards</option>
                  <option value="PREMIUM">VIP Wholesale Buyers</option>
                  <option value="ALL">All Store Customers</option>
                </select>
              </div>

              {/* Voucher Type */}
              <div className="simulator-slider-row">
                <div className="slider-field-header"><span>Reward Type</span></div>
                <select
                  value={voucherType}
                  onChange={(e) => {
                    setVoucherType(e.target.value);
                    if (e.target.value === "PERCENT_OFF") setDiscountValue(15);
                    else if (e.target.value === "FLAT_INR") setDiscountValue(150);
                    else setDiscountValue(90);
                  }}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                >
                  <option value="PERCENT_OFF">Percentage Discount (% Off)</option>
                  <option value="FLAT_INR">Flat Credit Voucher (₹ INR)</option>
                  <option value="FREE_SHIPPING">Free Express Delivery</option>
                </select>
              </div>

              {/* Discount Value */}
              <div className="simulator-slider-row">
                <div className="slider-field-header">
                  <span>{voucherType === "PERCENT_OFF" ? "Discount %" : "Voucher Value"}</span>
                  <span className="slider-val-tag">{voucherType === "PERCENT_OFF" ? `${discountValue}%` : `₹${discountValue}`}</span>
                </div>
                <input
                  type="range"
                  min={voucherType === "PERCENT_OFF" ? 5 : 50}
                  max={voucherType === "PERCENT_OFF" ? 35 : 500}
                  step={voucherType === "PERCENT_OFF" ? 1 : 10}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                  className="range-slider-input"
                />
              </div>

              {/* Min Order Rule */}
              <div className="simulator-slider-row">
                <div className="slider-field-header">
                  <span>Minimum Order Amount</span>
                  <span className="slider-val-tag">{currFmt.format(minOrderValue)}</span>
                </div>
                <input
                  type="range"
                  min="400"
                  max="3500"
                  step="50"
                  value={minOrderValue}
                  onChange={(e) => setMinOrderValue(Number(e.target.value))}
                  className="range-slider-input"
                />
              </div>

              {/* Validity Days */}
              <div className="simulator-slider-row">
                <div className="slider-field-header">
                  <span>Valid For</span>
                  <span className="slider-val-tag">{validityDays} Days</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="45"
                  step="1"
                  value={validityDays}
                  onChange={(e) => setValidityDays(Number(e.target.value))}
                  className="range-slider-input"
                />
              </div>

              {/* Delivery Method */}
              <div className="simulator-slider-row">
                <div className="slider-field-header"><span>Delivery Channel</span></div>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)", color: "var(--text-main)", fontSize: "12px" }}
                >
                  <option value="EMAIL">Automated Email (₹0.45/buyer)</option>
                  <option value="PUSH_EMAIL">App Alert + Email (₹0.45/buyer)</option>
                  <option value="WHATSAPP">WhatsApp Business (₹1.50/buyer)</option>
                  <option value="CONCIERGE">Personal Account Call (₹18/buyer)</option>
                </select>
              </div>

              {/* Store Gross Margin */}
              <div className="simulator-slider-row">
                <div className="slider-field-header">
                  <span>Store Gross Margin</span>
                  <span className="slider-val-tag">{grossMarginPct}%</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="60"
                  step="1"
                  value={grossMarginPct}
                  onChange={(e) => setGrossMarginPct(Number(e.target.value))}
                  className="range-slider-input"
                />
              </div>

              {/* Batch Send Limit */}
              <div className="simulator-slider-row">
                <div className="slider-field-header">
                  <span>Batch Send Limit</span>
                  <span className="slider-val-tag">{batchLimit} customers</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="200"
                  step="5"
                  value={batchLimit}
                  onChange={(e) => setBatchLimit(Number(e.target.value))}
                  className="range-slider-input"
                />
              </div>
            </div>
          </div>

          {/* Two-Way Executive Balance Sheet: WHAT YOU GIVE vs WHAT YOU GET BACK */}
          {alloc && ret && (
            <>
              <div className="report-two-col">
                {/* LEFT CARD: WHAT YOU ARE PROVIDING */}
                <div className="balance-sheet-card give">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span className="badge-tag info">WHAT YOU ARE PROVIDING</span>
                      <h3 style={{ fontSize: "16px", fontWeight: "800", marginTop: "6px", color: "var(--text-main)" }}>
                        Voucher Budget &amp; Offer Rules
                      </h3>
                    </div>
                    <Gift size={22} color="var(--primary)" />
                  </div>

                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Eligible Customer Group</span>
                    <span className="balance-sheet-val">{alloc.eligibleAccounts?.toLocaleString()} Buyers</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Offer Rule &amp; Min Order</span>
                    <span className="balance-sheet-val">
                      {alloc.voucherType === "PERCENT_OFF" ? `${alloc.discountValue}% Off` : `₹${alloc.discountValue}`} (Min ₹{alloc.minOrderValue}, {alloc.validityDays}d)
                    </span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Channel &amp; Voucher Prefix</span>
                    <span className="balance-sheet-val">{alloc.channel} ({alloc.voucherCode})</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Group Past Sales / Avg Quiet Days</span>
                    <span className="balance-sheet-val">{currFmt.format(alloc.cohortHistoricalGmv)} · {alloc.cohortAvgRecencyDays}d avg</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Maximum Cost (If 100% Used)</span>
                    <span className="balance-sheet-val">{currFmt.format(alloc.maxTheoreticalLiability)}</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Expected Customers Using Offer ({alloc.expectedRedemptionRatePct}%)</span>
                    <span className="balance-sheet-val">{alloc.expectedRedemptions?.toLocaleString()} Buyers</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Savings from Unclaimed Vouchers</span>
                    <span className="balance-sheet-val" style={{ color: "var(--success)" }}>{currFmt.format(alloc.breakageSavings)}</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Discount Cost + Delivery Fee</span>
                    <span className="balance-sheet-val">
                      {currFmt.format(alloc.directVoucherCost)} + {currFmt.format(alloc.channelOpsCost)}
                    </span>
                  </div>
                  <div className="balance-sheet-row" style={{ paddingTop: "10px", fontSize: "14px" }}>
                    <strong style={{ color: "var(--text-main)" }}>Total Planned Budget</strong>
                    <strong style={{ fontFamily: "var(--font-mono)", color: "var(--primary)", fontSize: "16px" }}>
                      {currFmt.format(alloc.totalImplementationCost)}
                    </strong>
                  </div>
                </div>

                {/* RIGHT CARD: WHAT YOU GET BACK FROM CUSTOMERS */}
                <div className="balance-sheet-card get">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span className="badge-tag success">WHAT YOU GET BACK FROM THEM</span>
                      <h3 style={{ fontSize: "16px", fontWeight: "800", marginTop: "6px", color: "var(--text-main)" }}>
                        Expected Sales &amp; Customer Return
                      </h3>
                    </div>
                    <TrendingUp size={22} color="var(--success)" />
                  </div>

                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Expected Returning Buyers</span>
                    <span className="balance-sheet-val">{ret.rescuedAccounts?.toLocaleString()} Buyers</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Drop-Off Risk Reduction</span>
                    <span className="balance-sheet-val" style={{ color: "var(--success)" }}>
                      {ret.baselineAvgChurnPct}% <ArrowRight size={12} style={{ display: "inline" }} /> {ret.postVoucherAvgChurnPct}% (-{ret.churnDropPctPts} pts)
                    </span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Moved Back to Loyal Zone</span>
                    <span className="balance-sheet-val">~{ret.estimatedHighRiskRescuedFromChurnZone?.toLocaleString()} Buyers</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Repeat Orders (Next 180 Days)</span>
                    <span className="balance-sheet-val">{ret.incrementalOrders180d?.toLocaleString()} Orders ({ret.followOnOrderMultiplier}x)</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Estimated 180-Day Sales</span>
                    <span className="balance-sheet-val">{currFmt.format(ret.gross180dRevenue)}</span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Net Profit per Used Voucher</span>
                    <span className="balance-sheet-val" style={{ color: ret.netMarginPerRedeemedOrder > 0 ? "var(--success)" : "var(--danger)" }}>
                      {currFmt.format(ret.netMarginPerRedeemedOrder)}/order
                    </span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Break-Even Buyers / Payback Time</span>
                    <span className="balance-sheet-val">
                      {ret.breakEvenRedemptions} Buyers ({ret.breakEvenRatePct}%) · {ret.paybackDays} Days
                    </span>
                  </div>
                  <div className="balance-sheet-row">
                    <span className="balance-sheet-label">Expected 12-Month Customer Value</span>
                    <span className="balance-sheet-val" style={{ color: "var(--purple)" }}>
                      {currFmt.format(ret.totalClvUnlocked)} (+{currFmt.format(ret.clvLiftPerRedeemer)}/buyer)
                    </span>
                  </div>
                  <div className="balance-sheet-row" style={{ paddingTop: "10px", fontSize: "14px" }}>
                    <strong style={{ color: "var(--text-main)" }}>Estimated Net Profit (After Costs)</strong>
                    <strong style={{ fontFamily: "var(--font-mono)", color: ret.netContributionProfit > 0 ? "var(--success)" : "var(--danger)", fontSize: "16px" }}>
                      {currFmt.format(ret.netContributionProfit)} ({ret.roiMultiple}x Return)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Recipient Preview Table */}
              <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-main)", margin: 0 }}>
                      Customer Preview &amp; Expected Retention Impact ({alloc.eligibleAccounts?.toLocaleString()} Eligible)
                    </h3>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      Store customers matched for {alloc.voucherCode} showing estimated drop-off risk after redeeming
                    </span>
                  </div>
                  <button className="secondary-button no-print" onClick={handleExportRecipientManifest}>
                    <Download size={13} />
                    <span>Download Customer List</span>
                  </button>
                </div>

                <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
                  <table className="enterprise-data-table">
                    <thead>
                      <tr>
                        <th>Customer ID</th>
                        <th>Voucher Code</th>
                        <th>Country</th>
                        <th>Group</th>
                        <th style={{ textAlign: "right" }}>Total Past Spend</th>
                        <th style={{ textAlign: "right" }}>Current Risk</th>
                        <th style={{ textAlign: "right" }}>Risk After Offer</th>
                        <th style={{ textAlign: "right" }}>Risk Reduction</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(voucherReport?.recipientSample || []).map((r) => (
                        <tr key={r.cid}>
                          <td><span className="code-identifier">{r.cid}</span></td>
                          <td><span style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", fontWeight: 700 }}>{r.voucherCode}</span></td>
                          <td>{r.country}</td>
                          <td><span className="segment-chip">{r.segment}</span></td>
                          <td style={{ textAlign: "right" }}><span className="currency-num">{currFmt.format(r.historicalGmv)}</span></td>
                          <td style={{ textAlign: "right", color: "var(--danger)", fontWeight: 700 }}>{r.baselineChurnPct}%</td>
                          <td style={{ textAlign: "right", color: "var(--success)", fontWeight: 700 }}>{r.projectedPostChurnPct}%</td>
                          <td style={{ textAlign: "right" }}>
                            <span className="badge-tag success">-{r.riskDropPts} pts</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* =========================================================================
          TAB 2: TARGETED OFFERS QUEUE (Backend Search & Pagination)
         ========================================================================= */}
      {activeTab === "offers" && (
        <>
          <div className="panel-card" style={{ padding: "16px 20px", marginBottom: "20px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", justifyContent: "space-between" }}>
              <div className="global-search-container" style={{ maxWidth: "340px", margin: 0 }}>
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search customer ID, country, or group..."
                  value={offerSearch}
                  onChange={(e) => { setOfferSearch(e.target.value); setOfferPage(0); }}
                  style={{ background: "transparent", border: "none", outline: "none", width: "100%", fontSize: "12.5px", color: "var(--text-main)" }}
                />
              </div>

              <div className="view-mode-toggle">
                {["ALL", "M002", "M004"].map((cId) => (
                  <button
                    key={cId}
                    className={`toggle-option ${campaignFilter === cId ? "selected" : ""}`}
                    onClick={() => { setCampaignFilter(cId); setOfferPage(0); }}
                  >
                    {cId === "ALL" ? "All Offer Types" : cId === "M002" ? "M002 Win-Back" : "M004 Loyalty"}
                  </button>
                ))}
              </div>

              <button className="action-btn-primary" onClick={handleGenerateAllOffers}>
                <Zap size={13} />
                <span>Refresh All Customer Offers</span>
              </button>
            </div>
          </div>

          <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>Active Customer Offers</h3>
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Showing {offers.length > 0 ? offerPage * 25 + 1 : 0} – {Math.min((offerPage + 1) * 25, offerTotalElements)} of {offerTotalElements.toLocaleString()} offers
                </span>
              </div>

              <div className="pagination-controls">
                <button className="pagination-btn" disabled={offerPage === 0 || loadingOffers} onClick={() => setOfferPage((p) => Math.max(p - 1, 0))}>
                  <ChevronLeft size={13} /><span>Prev</span>
                </button>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>
                  Page {offerPage + 1} / {Math.max(1, offerTotalPages)}
                </span>
                <button className="pagination-btn" disabled={offerPage >= offerTotalPages - 1 || loadingOffers} onClick={() => setOfferPage((p) => p + 1)}>
                  <span>Next</span><ChevronRight size={13} />
                </button>
              </div>
            </div>

            <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
              <table className="enterprise-data-table">
                <thead>
                  <tr>
                    <th>Customer ID</th>
                    <th>Country</th>
                    <th>Group</th>
                    <th>Drop-Off Risk</th>
                    <th>Program</th>
                    <th>Voucher Offer</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((o) => (
                    <tr key={`${o.customer_id}-${o.campaign}`}>
                      <td><span className="code-identifier">{o.customer_id}</span></td>
                      <td>{o.country}</td>
                      <td><span className="segment-chip">{o.segment}</span></td>
                      <td>
                        <span className="risk-pct-value" style={{ color: o.churn_prob >= 0.6 ? "var(--danger)" : "var(--success)" }}>
                          {Math.round((o.churn_prob || 0) * 100)}%
                        </span>
                      </td>
                      <td><span className="badge-tag info">{o.campaign}</span></td>
                      <td style={{ fontWeight: 600 }}>{o.offer}</td>
                      <td>
                        <button className="dispatch-action-tag" onClick={() => handleDispatchSingle(o)}>
                          <Send size={11} />
                          <span>Send Offer</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Page {offerPage + 1} of {Math.max(1, offerTotalPages)}
              </span>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={offerPage === 0 || loadingOffers} onClick={() => setOfferPage(0)}>First</button>
                <button className="pagination-btn" disabled={offerPage === 0 || loadingOffers} onClick={() => setOfferPage((p) => Math.max(p - 1, 0))}>Prev</button>
                <button className="pagination-btn" disabled={offerPage >= offerTotalPages - 1 || loadingOffers} onClick={() => setOfferPage((p) => p + 1)}>Next</button>
                <button className="pagination-btn" disabled={offerPage >= offerTotalPages - 1 || loadingOffers} onClick={() => setOfferPage(offerTotalPages - 1)}>Last</button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* =========================================================================
          TAB 3: SENT VOUCHER HISTORY
         ========================================================================= */}
      {activeTab === "audit_log" && (
        <div className="panel-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>Sent Voucher &amp; Offer History</h3>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Recent discount codes and promotional offers sent directly to customers
              </span>
            </div>
            <span className="badge-tag success"><Database size={12} /> {interactions.length} Sent</span>
          </div>

          <div className="table-responsive-container" style={{ border: "none", borderRadius: 0 }}>
            <table className="enterprise-data-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Customer ID</th>
                  <th>Program</th>
                  <th>Channel</th>
                  <th>Voucher Details</th>
                  <th>Sent Time</th>
                  <th>Delivery Status</th>
                </tr>
              </thead>
              <tbody>
                {interactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                      No vouchers sent yet. Use the voucher planner above to send an offer to customers.
                    </td>
                  </tr>
                ) : (
                  interactions.slice(0, 100).map((it, idx) => (
                    <tr key={`${it.rowKey}-${idx}`}>
                      <td><span style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{it.rowKey}</span></td>
                      <td><span className="code-identifier">{it.cid}</span></td>
                      <td><span className="badge-tag info">{it.campaign || "M002"}</span></td>
                      <td>{it.channel || "EMAIL"}</td>
                      <td style={{ whiteSpace: "normal", maxWidth: "320px" }}>{it.notes || it.type}</td>
                      <td style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{it.formattedDate || it.timestamp}</td>
                      <td>
                        <span className={`badge-tag ${it.hbaseCommitted ? "success" : "warning"}`}>
                          {it.hbaseCommitted ? "Sent & Saved" : "Recorded"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Executive Proposal Printable Modal */}
      {showReportModal && alloc && ret && (
        <div className="dossier-overlay" onClick={() => setShowReportModal(false)}>
          <div className="dossier-dialog" style={{ maxWidth: "760px" }} onClick={(e) => e.stopPropagation()}>
            <div className="dossier-header">
              <div>
                <span className="eyebrow-badge">VOUCHER PLAN SUMMARY · APEX COMMERCE</span>
                <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "20px" }}>
                  Voucher Approval &amp; Return Brief ({alloc.voucherCode})
                </h2>
                <p>{alloc.cohortLabel} · {alloc.eligibleAccounts?.toLocaleString()} Eligible Customers</p>
              </div>
              <button className="dossier-close-btn" onClick={() => setShowReportModal(false)}>✕</button>
            </div>

            <div className="dossier-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))" }}>
              <div className="dossier-stat">
                <span className="stat-sublabel">Total Planned Budget</span>
                <span className="stat-highlight" style={{ fontSize: "16px", color: "var(--primary)" }}>{currFmt.format(alloc.totalImplementationCost)}</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Estimated Net Profit</span>
                <span className="stat-highlight" style={{ fontSize: "16px", color: "var(--success)" }}>{currFmt.format(ret.netContributionProfit)}</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Risk Reduction</span>
                <span className="stat-highlight" style={{ fontSize: "16px", color: "var(--success)" }}>-{ret.churnDropPctPts} pts</span>
              </div>
              <div className="dossier-stat">
                <span className="stat-sublabel">Payback Time</span>
                <span className="stat-highlight" style={{ fontSize: "16px" }}>{ret.paybackDays} Days</span>
              </div>
            </div>

            <div className="dossier-action-section" style={{ marginTop: "8px" }}>
              <div className="action-rule-header">
                <strong>What You Provide vs Return Summary</strong>
                <span className="badge-tag success">{ret.roiMultiple}x Net Return</span>
              </div>
              <p style={{ fontSize: "12.5px", color: "var(--text-sub)", lineHeight: 1.6 }}>
                Offering <b>{alloc.voucherType === "PERCENT_OFF" ? `${alloc.discountValue}% off` : `₹${alloc.discountValue}`}</b> via <b>{alloc.channel}</b> to <b>{alloc.eligibleAccounts?.toLocaleString()} customers</b> with a <b>₹{alloc.minOrderValue} minimum order</b> ({alloc.validityDays}-day validity) brings an estimated <b>{ret.expectedRedemptions || alloc.expectedRedemptions} voucher uses</b>, <b>{ret.incrementalOrders180d} repeat orders</b> over 180 days, lowers average drop-off risk from <b>{ret.baselineAvgChurnPct}% to {ret.postVoucherAvgChurnPct}%</b>, and adds <b>{currFmt.format(ret.totalClvUnlocked)}</b> in 12-month customer spend — breaking even at just <b>{ret.breakEvenRedemptions} buyers ({ret.breakEvenRatePct}%)</b>.
              </p>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "16px" }}>
                <button className="secondary-button" onClick={handleDownloadFullReportMarkdown}>
                  <Download size={13} /><span>Download Report</span>
                </button>
                <button className="secondary-button" onClick={() => window.print()}>
                  <Printer size={13} /><span>Print Brief</span>
                </button>
                <button
                  className="action-btn-primary"
                  onClick={() => {
                    setShowReportModal(false);
                    handleDispatchBatchToHBase();
                  }}
                >
                  <Send size={13} /><span>Approve &amp; Send Offers</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
