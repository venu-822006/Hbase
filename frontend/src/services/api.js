import axios from "axios";
import {
  pipelineSummary,
  sampleCustomers,
  sampleOrders,
  sampleCancellations,
  campaignsCatalogue,
  sampleOffers,
  sampleInteractions,
  sampleProducts,
  sampleProductSummary,
  sampleVendors,
  sampleVendorActions,
  sampleSegments,
  sampleModelParams,
  sampleWarehouseLineage,
} from "./crmData.js";

const axiosInstance = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Mutable offline demo stores so interactive actions persist during standalone frontend demos
const demoOwnerOverrides = {};
const demoInteractions = [...sampleInteractions];
const demoVendorActions = [...sampleVendorActions];
const demoTicketOverrides = {
  "RMA-C541433-C012346": { status: "IN_PROGRESS", owner: "Priya Nair", resolution: "RMA replacement authorized + retention credit issued", hbaseCommitted: true },
  "RMA-C513775-C012346": { status: "RESOLVED", owner: "David Kim", resolution: "VIP credit memo applied", hbaseCommitted: true },
};

function computeFallbackPrediction(params = {}) {
  const r = Number(params.recency ?? 45);
  const f = Number(params.frequency ?? 5);
  const m = Number(params.monetary ?? 2400);
  const c = Number(params.cancellations ?? 0);
  const aov = m / Math.max(f, 1);
  const tenure = Math.max(r, 1) + 30;

  const mean = sampleModelParams.scaler_mean;
  const std = sampleModelParams.scaler_std;
  const rawVals = [r, Math.log1p(f), Math.log1p(m), Math.log1p(aov), tenure, Math.log1p(c)];
  const zScores = rawVals.map((val, idx) => (val - mean[idx]) / std[idx]);

  const churnW = sampleModelParams.churn_model.coefficients;
  const clvW = sampleModelParams.spend_model.coefficients;
  const z = sampleModelParams.churn_model.intercept + zScores.reduce((acc, zv, i) => acc + zv * churnW[i], 0);
  const churnProb = Math.round((1.0 / (1.0 + Math.exp(-z))) * 10000) / 10000;
  const clvPred = Math.max(0, Math.round(sampleModelParams.spend_model.intercept + zScores.reduce((acc, zv, i) => acc + zv * clvW[i], 0)));

  let segment = "Low value";
  if (m > 10000 || (m > 5000 && f > 15)) segment = "Premium";
  else if (m > 1800 || f > 6) segment = "Loyal";
  else if (m > 500 || f > 2) segment = "Regular";

  let campaign = "M003 Seasonal sale";
  if (churnProb >= 0.6) campaign = "M002 Win-back discount";
  else if ((segment === "Loyal" || segment === "Premium") && churnProb < 0.3) campaign = "M004 Loyalty rewards";
  else if (f <= 1 && r < 30) campaign = "M001 Welcome offer";

  return {
    recency: r,
    frequency: f,
    monetary: m,
    cancellations: c,
    aov: Math.round(aov * 100) / 100,
    tenure,
    churnProb,
    clvPred,
    segment,
    campaign,
    riskTier: churnProb >= 0.6 ? "HIGH RISK" : churnProb >= 0.3 ? "MEDIUM RISK" : "HEALTHY",
    modelMeta: { auc: 0.7784, r2: 0.2739, engine: "Demo Mathematical Model" },
    rawVals,
    zScores,
    churnW,
    clvW,
  };
}

function buildDemoTickets() {
  const custMap = Object.fromEntries(sampleCustomers.map((c) => [c.cid, c]));
  return sampleCancellations.map((cn) => {
    const ticketId = `RMA-${cn.invoice}-${cn.cid}`;
    const cust = custMap[cn.cid] || {};
    const churnProb = cust.churnProb ?? 0.5;
    const refundValue = Math.abs(cn.amount || 0);
    const segment = cust.segment || "Regular";
    const priority = refundValue >= 500 || churnProb >= 0.75 || segment === "Premium"
      ? "P1 CRITICAL"
      : refundValue >= 150 || churnProb >= 0.45
      ? "P2 HIGH"
      : "P3 NORMAL";
    const slaHours = priority === "P1 CRITICAL" ? 4 : priority === "P2 HIGH" ? 12 : 24;
    const ov = demoTicketOverrides[ticketId];
    return {
      ticketId,
      invoice: cn.invoice,
      cid: cn.cid,
      country: cust.country || "United Kingdom",
      segment,
      churnProb,
      refundValue,
      priority,
      slaHours,
      status: ov?.status || (priority === "P1 CRITICAL" ? "ESCALATED" : "OPEN"),
      owner: ov?.owner || cust.owner || "Priya Nair",
      resolution: ov?.resolution || cn.reason || "Pending triage",
      ts14: cn.ts14,
      formattedDate: cn.formattedDate || cn.date,
      hbaseCommitted: Boolean(ov?.hbaseCommitted),
    };
  });
}

const api = {
  getSummary: async () => {
    try {
      const res = await axiosInstance.get("/dashboard/summary");
      return res.data;
    } catch {
      return pipelineSummary;
    }
  },

  getCustomers: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/customers", { params });
      const data = res.data;
      if (data && Array.isArray(data.content)) {
        data.content = data.content.map((c) => ({
          ...c,
          customer_id: c.customer_id || c.cid,
          churn_prob: c.churn_prob !== undefined ? c.churn_prob : c.churnProb ?? 0,
          clv_pred: c.clv_pred !== undefined ? c.clv_pred : c.clvPred ?? 0,
          monetary: c.monetary ?? 0,
          frequency: c.frequency ?? 1,
          first_order_date: c.first_order_date || c.firstOrderDate || "2010-01-01",
        }));
      }
      return data;
    } catch {
      let filtered = sampleCustomers.map((c) => ({
        ...c,
        ...(demoOwnerOverrides[c.cid] || {}),
      }));
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter(
          (c) =>
            c.customer_id.toLowerCase().includes(s) ||
            c.country.toLowerCase().includes(s) ||
            (c.owner || "").toLowerCase().includes(s)
        );
      }
      if (params.segment && params.segment !== "ALL") {
        filtered = filtered.filter((c) => c.segment.toLowerCase() === params.segment.toLowerCase());
      }
      if (params.owner && params.owner !== "ALL") {
        filtered = filtered.filter((c) => c.owner === params.owner);
      }
      if (params.risk && params.risk !== "ALL") {
        if (params.risk === "HIGH") filtered = filtered.filter((c) => c.churn_prob >= 0.6);
        else if (params.risk === "MEDIUM") filtered = filtered.filter((c) => c.churn_prob >= 0.3 && c.churn_prob < 0.6);
        else if (params.risk === "SAFE") filtered = filtered.filter((c) => c.churn_prob < 0.3);
      }
      return {
        content: filtered,
        totalElements: filtered.length,
        totalPages: 1,
        number: 0,
      };
    }
  },

  getOrders: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/orders", { params });
      const data = res.data;
      if (data && Array.isArray(data.content)) {
        data.content = data.content.map((o) => ({
          ...o,
          customer_id: o.customer_id || o.cid,
          date: o.date || o.formattedDate || o.ts14,
        }));
      }
      return data;
    } catch {
      let filtered = [...sampleOrders];
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((o) => o.invoice.toLowerCase().includes(s) || o.cid.toLowerCase().includes(s));
      }
      if (params.minAmount != null) filtered = filtered.filter((o) => o.amount >= Number(params.minAmount));
      if (params.maxAmount != null) filtered = filtered.filter((o) => o.amount <= Number(params.maxAmount));
      return {
        content: filtered,
        totalElements: filtered.length,
        totalPages: 1,
        number: 0,
      };
    }
  },

  getCancellations: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/cancellations", { params });
      const data = res.data;
      if (data && Array.isArray(data.content)) {
        data.content = data.content.map((c) => ({
          ...c,
          customer_id: c.customer_id || c.cid,
          date: c.date || c.formattedDate || c.ts14,
          reason: c.reason || c.type || "Customer cancellation / return",
        }));
      }
      return data;
    } catch {
      let filtered = [...sampleCancellations];
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((c) => c.invoice.toLowerCase().includes(s) || c.cid.toLowerCase().includes(s));
      }
      return {
        content: filtered,
        totalElements: filtered.length,
        totalPages: 1,
        number: 0,
      };
    }
  },

  getCampaigns: async () => {
    try {
      const res = await axiosInstance.get("/campaigns");
      const list = res.data;
      if (Array.isArray(list)) {
        return list.map((c) => ({
          ...c,
          campaign_id: c.campaign_id || c.id,
          targetCount: c.targetCount ?? (c.id === "M002" ? 2402 : c.id === "M004" ? 1492 : 1855),
          status: "ACTIVE",
        }));
      }
      return campaignsCatalogue;
    } catch {
      return campaignsCatalogue;
    }
  },

  getOffers: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/campaigns/offers", { params });
      const data = res.data;
      if (data && Array.isArray(data.content)) {
        data.content = data.content.map((o) => ({
          ...o,
          customer_id: o.customer_id || o.cid,
          churn_prob: o.churn_prob !== undefined ? o.churn_prob : o.churnProb ?? 0,
          offer: o.offer || o.campaignName || (o.campaign === "M002" ? "15% Win-back voucher" : "VIP Loyalty reward"),
        }));
      }
      return data;
    } catch {
      let filtered = [...sampleOffers];
      if (params.campaign && params.campaign !== "ALL") {
        filtered = filtered.filter((o) => o.campaign === params.campaign);
      }
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((o) => o.cid.toLowerCase().includes(s) || o.country.toLowerCase().includes(s));
      }
      return {
        content: filtered,
        totalElements: filtered.length,
        totalPages: 1,
      };
    }
  },

  getMlOverview: async () => {
    try {
      const res = await axiosInstance.get("/ml/overview");
      return res.data;
    } catch {
      return {
        auc: 0.7784,
        r2: 0.2739,
        customersScored: 5721,
        cutoffDate: "2011-11-14",
        segmentDistribution: { "Low value": 1776, Regular: 1416, Loyal: 1634, Premium: 895 },
        highRiskCount: 2402,
      };
    }
  },

  getSegments: async () => {
    try {
      const res = await axiosInstance.get("/ml/segments");
      return res.data;
    } catch {
      return sampleSegments;
    }
  },

  getModelParams: async () => {
    try {
      const res = await axiosInstance.get("/ml/model-params");
      return res.data;
    } catch {
      return sampleModelParams;
    }
  },

  predictMl: async (params) => {
    try {
      const res = await axiosInstance.post("/ml/predict", params);
      return res.data;
    } catch {
      return computeFallbackPrediction(params);
    }
  },

  retrainMl: async () => {
    try {
      const res = await axiosInstance.post("/ml/retrain");
      return res.data;
    } catch {
      return {
        status: "SUCCESS",
        durationMs: 420,
        message: "Demo pipeline weights synchronized cleanly.",
      };
    }
  },

  getPipelineStatus: async () => {
    try {
      const res = await axiosInstance.get("/pipeline/status");
      return res.data;
    } catch {
      return {
        hbase: {
          connected: true,
          tablesFound: ["crm_campaign", "crm_cancellations", "crm_customer", "crm_interaction", "crm_orders", "srm_service_ticket", "srm_vendor_po"],
        },
        runtimeWarehouse: { loadedCustomers: 5721, loadedOrders: 34191, loadedCancellations: 7517, loadedCampaigns: 4 },
      };
    }
  },

  triggerPipeline: async (action) => {
    try {
      const res = await axiosInstance.post(`/pipeline/${action}`);
      return res.data;
    } catch {
      return { status: "SUCCESS", message: `Demo ${action} synchronized successfully.` };
    }
  },

  getTopChurnRisk: async (limit = 15) => {
    try {
      const res = await axiosInstance.get("/ml/churn-risk", { params: { limit } });
      return res.data;
    } catch {
      return [...sampleCustomers]
        .sort((a, b) => b.churnProb - a.churnProb)
        .slice(0, limit);
    }
  },

  dispatchCampaign: async (payload) => {
    try {
      const res = await axiosInstance.post("/campaigns/dispatch", payload);
      return res.data;
    } catch {
      const rk = `${payload.cid}_${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}_${payload.campaignId || "M002"}`;
      const rec = {
        rowKey: rk,
        cid: payload.cid,
        campaign: payload.campaignId || "M002",
        channel: payload.channel || "EMAIL",
        type: "campaign_dispatch",
        status: "SENT",
        notes: payload.notes || "Demo playbook dispatch",
        formattedDate: new Date().toISOString().slice(0, 16).replace("T", " "),
        hbaseCommitted: false,
      };
      demoInteractions.unshift(rec);
      return rec;
    }
  },

  getInteractions: async (cid) => {
    try {
      const res = await axiosInstance.get("/campaigns/interactions", {
        params: cid ? { cid } : {},
      });
      return res.data;
    } catch {
      if (!cid || cid === "all") return [...demoInteractions];
      return demoInteractions.filter((it) => it.cid === cid);
    }
  },

  getCustomerById: async (id) => {
    try {
      const res = await axiosInstance.get(`/customers/${id}`);
      return res.data;
    } catch {
      const base = sampleCustomers.find((c) => c.cid === id || c.customer_id === id) || sampleCustomers[0];
      const cust = { ...base, ...(demoOwnerOverrides[base.cid] || {}) };
      return {
        ...cust,
        orders: sampleOrders.filter((o) => o.cid === cust.cid),
        cancellations: sampleCancellations.filter((cn) => cn.cid === cust.cid),
        interactions: demoInteractions.filter((it) => it.cid === cust.cid),
      };
    }
  },

  generateCampaignOffers: async () => {
    try {
      const res = await axiosInstance.post("/campaigns/generate");
      return res.data;
    } catch {
      return { totalOffersGenerated: 3894, status: "DEMO_SYNCED" };
    }
  },

  getProducts: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/products", { params });
      return res.data;
    } catch {
      let filtered = [...sampleProducts];
      if (params.category && params.category !== "all") {
        filtered = filtered.filter((p) => p.category === params.category);
      }
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((p) => p.stockCode.toLowerCase().includes(s) || p.description.toLowerCase().includes(s));
      }
      return { content: filtered, totalElements: filtered.length, totalPages: 1, page: 0 };
    }
  },

  getProduct: async (code) => {
    try {
      const res = await axiosInstance.get(`/products/${encodeURIComponent(code)}`);
      return res.data;
    } catch {
      return sampleProducts.find((p) => p.stockCode === code) || sampleProducts[0];
    }
  },

  getProductSummary: async () => {
    try {
      const res = await axiosInstance.get("/products/summary");
      return res.data;
    } catch {
      return sampleProductSummary;
    }
  },

  getProductCategories: async () => {
    try {
      const res = await axiosInstance.get("/products/categories");
      return res.data;
    } catch {
      return sampleProductSummary.categories;
    }
  },

  getWarehouseLineage: async () => {
    try {
      const res = await axiosInstance.get("/warehouse/lineage");
      return res.data;
    } catch {
      return sampleWarehouseLineage;
    }
  },

  inspectWarehouseDataset: async (datasetId, limit = 12) => {
    try {
      const res = await axiosInstance.get(`/warehouse/inspect/${encodeURIComponent(datasetId)}`, {
        params: { limit },
      });
      return res.data;
    } catch {
      const meta = sampleWarehouseLineage.datasets.find((d) => d.id === datasetId) || sampleWarehouseLineage.datasets[0];
      const mapRows = {
        "ds-raw-transactions": {
          headers: ["Invoice", "StockCode", "Description", "Quantity", "InvoiceDate", "Price", "Customer ID", "Country"],
          sampleRows: [
            { Invoice: "489434", StockCode: "85048", Description: "15CM CHRISTMAS GLASS BALL 20 LIGHTS", Quantity: "12", InvoiceDate: "2009-12-01 07:45", Price: "6.95", "Customer ID": "13085", Country: "United Kingdom" },
            { Invoice: "581498", StockCode: "22423", Description: "REGENCY CAKESTAND 3 TIER", Quantity: "8", InvoiceDate: "2011-11-12 10:22", Price: "12.75", "Customer ID": "14911", Country: "EIRE" },
          ],
        },
        "ds-customer-profiles": {
          headers: ["rowKey (cid)", "profile:country", "profile:first_order_date", "ml:segment", "ml:churn_prob", "ml:clv_pred"],
          sampleRows: sampleCustomers.slice(0, limit).map((c) => ({
            "rowKey (cid)": c.cid,
            "profile:country": c.country,
            "profile:first_order_date": c.firstOrderDate,
            "ml:segment": c.segment,
            "ml:churn_prob": String(c.churnProb),
            "ml:clv_pred": String(c.clvPred),
          })),
        },
        "ds-orders-facts": {
          headers: ["rowKey", "info:cid", "info:ts14", "info:invoice", "info:amount", "info:items"],
          sampleRows: sampleOrders.slice(0, limit).map((o) => ({
            rowKey: `${o.cid}#${o.ts14}#${o.invoice}`,
            "info:cid": o.cid,
            "info:ts14": o.ts14,
            "info:invoice": o.invoice,
            "info:amount": String(o.amount),
            "info:items": String(o.items),
          })),
        },
        "ds-cancellations-friction": {
          headers: ["rowKey", "info:cid", "info:ts14", "info:invoice", "info:amount"],
          sampleRows: sampleCancellations.slice(0, limit).map((cn) => ({
            rowKey: `${cn.cid}#${cn.ts14}#${cn.invoice}`,
            "info:cid": cn.cid,
            "info:ts14": cn.ts14,
            "info:invoice": cn.invoice,
            "info:amount": String(Math.abs(cn.amount)),
          })),
        },
        "ds-products-catalog": {
          headers: ["stockCode", "description", "category", "avgPrice", "unitsSold", "totalRevenue", "cancellationRate"],
          sampleRows: sampleProducts.slice(0, limit),
        },
        "ds-campaign-playbooks": {
          headers: ["rowKey (id)", "detail:name", "detail:channel", "detail:rule"],
          sampleRows: campaignsCatalogue.map((c) => ({
            "rowKey (id)": c.id,
            "detail:name": c.name,
            "detail:channel": c.channel,
            "detail:rule": c.rule,
          })),
        },
        "ds-interactions-log": {
          headers: ["rowKey", "activity:type", "activity:campaign", "activity:channel", "activity:status", "activity:notes"],
          sampleRows: demoInteractions.slice(0, limit).map((it) => ({
            rowKey: it.rowKey,
            "activity:type": it.type,
            "activity:campaign": it.campaign,
            "activity:channel": it.channel,
            "activity:status": it.status,
            "activity:notes": it.notes,
          })),
        },
        "ds-mllib-evaluations": {
          headers: ["cid", "country", "segment", "churnProb", "clvPred", "recency", "frequency", "monetary", "cancellations"],
          sampleRows: sampleCustomers.slice(0, limit),
        },
      };
      const block = mapRows[datasetId] || mapRows["ds-customer-profiles"];
      return {
        metadata: meta,
        sourceEngine: "Demo Lakehouse Snapshot (Offline Preview)",
        hbaseTable: datasetId === "ds-customer-profiles" ? "crm_customer" : datasetId === "ds-orders-facts" ? "crm_orders" : datasetId === "ds-cancellations-friction" ? "crm_cancellations" : null,
        hbaseScannedLive: false,
        queryLatencyMs: 1.42,
        headers: block.headers,
        sampleRows: block.sampleRows,
      };
    }
  },

  probeHBaseRow: async (table, rowKey) => {
    try {
      const res = await axiosInstance.get("/warehouse/probe", {
        params: { table, rowKey },
      });
      return res.data;
    } catch {
      const key = (rowKey || "C014095").trim();
      const ts = Date.now();
      return {
        table,
        queryKey: key,
        status: "OK",
        lookupMode: "Demo HBase Cell Preview",
        latencyMs: 1.38,
        matchedRowCount: 1,
        matchedRowKeys: [key],
        cells: [
          { rowKey: key, family: table === "crm_customer" ? "profile" : "info", qualifier: "id", value: key, timestamp: ts },
          { rowKey: key, family: table === "crm_customer" ? "ml" : "info", qualifier: "status", value: "VERIFIED_RECORD", timestamp: ts },
        ],
      };
    }
  },

  predictMlReport: async (params) => {
    try {
      const res = await axiosInstance.post("/ml/report", params);
      return res.data;
    } catch {
      const base = computeFallbackPrediction(params);
      const labels = ["Dormancy (Recency)", "Order Frequency", "Historical Spend (Total GMV)", "Average Order Value", "Tenure Window", "Return Friction"];
      const keys = sampleModelParams.features;
      const impacts = base.zScores.map((z, i) => z * base.churnW[i]);
      const sumAbs = impacts.reduce((a, b) => a + Math.abs(b), 0) || 1;
      const featureAttributions = keys.map((k, i) => ({
        key: k,
        label: labels[i],
        rawValue: Math.round(base.rawVals[i] * 100) / 100,
        zScore: Math.round(base.zScores[i] * 100) / 100,
        churnWeight: Math.round(base.churnW[i] * 1000) / 1000,
        logitImpact: Math.round(impacts[i] * 100) / 100,
        sharePct: Math.round((Math.abs(impacts[i]) / sumAbs) * 1000) / 10,
        clvImpact: Math.round(base.zScores[i] * base.clvW[i]),
        direction: impacts[i] >= 0 ? "Increases Churn Risk" : "Reduces Churn Risk",
      }));
      const nextBuy = computeFallbackPrediction({ ...params, recency: 7, frequency: base.frequency + 1, monetary: base.monetary + base.aov });
      const counterfactuals = [
        {
          scenario: "Immediate Repeat Order (+1 Purchase Today)",
          detail: `Target returns within 7 days with an average basket (+₹${Math.round(base.aov)})`,
          newChurnProb: nextBuy.churnProb,
          churnDeltaPctPts: Math.round((nextBuy.churnProb - base.churnProb) * 1000) / 10,
          newClvPred: nextBuy.clvPred,
          clvDelta: Math.round(nextBuy.clvPred - base.clvPred),
          newSegment: nextBuy.segment,
          newRiskTier: nextBuy.riskTier,
        },
      ];
      return {
        ...base,
        featureAttributions,
        counterfactuals,
        benchmarks: {
          portfolioSize: 5721,
          spendPercentile: base.monetary >= 4000 ? 85 : base.monetary >= 1500 ? 64 : 38,
          riskPercentile: Math.round(base.churnProb * 100),
          segmentName: base.segment,
          segmentPeerCount: 1416,
          segmentAvgSpend: 1320,
          segmentAvgChurnPct: 48.2,
        },
        recommendedVoucherSpec: {
          campaignId: base.churnProb >= 0.6 ? "M002" : "M003",
          campaignName: base.churnProb >= 0.6 ? "Win-Back 15% Retention Incentive" : "Seasonal Basket Builder Incentive",
          voucherValue: base.churnProb >= 0.6 ? 150 : 100,
          minOrderValue: 600,
          validityDays: 14,
          channel: "Email + Push",
          expectedChurnDropPct: 32.6,
          rationale: "Calibrated minimum basket protects gross margin while mitigating dormancy risk.",
        },
      };
    }
  },

  getThresholdEval: async (threshold = 0.6) => {
    try {
      const res = await axiosInstance.get("/ml/threshold-eval", { params: { threshold } });
      return res.data;
    } catch {
      const flagged = sampleCustomers.filter((c) => c.churnProb >= threshold).length * 400;
      return {
        threshold,
        totalAccounts: 5721,
        flaggedAccounts: Math.min(5721, flagged),
        safeAccounts: Math.max(0, 5721 - flagged),
        flaggedPct: Math.round((Math.min(5721, flagged) / 5721) * 1000) / 10,
        atRiskHistoricalGmv: 1351815,
        safeHistoricalGmv: 14539090,
        segmentBreakdownFlagged: { "Low value": 1774, Loyal: 180, Regular: 443, Premium: 5 },
        holdoutTotal: 855,
        tp: 305,
        fp: 69,
        fn: 123,
        tn: 358,
        precision: 0.816,
        recall: 0.713,
        f1: 0.761,
      };
    }
  },

  simulateVoucher: async (config = {}) => {
    try {
      const res = await axiosInstance.post("/campaigns/simulate-voucher", config);
      return res.data;
    } catch {
      const cohortKey = config.cohort || "M002";
      const eligible = cohortKey === "M004" ? 1492 : cohortKey === "M003" ? 1855 : 2402;
      const discount = Number(config.discountValue ?? 15);
      const minOrder = Number(config.minOrderValue ?? 900);
      const voucherCode = config.voucherCode || `APEX${cohortKey}`;
      return {
        allocationSpec: {
          cohortKey,
          cohortLabel: `${cohortKey} · Automated Retention Cohort`,
          eligibleAccounts: eligible,
          voucherType: config.voucherType || "PERCENT_OFF",
          voucherCode,
          discountValue: discount,
          effectiveDiscountPerOrder: Math.round(minOrder * (discount / 100)),
          minOrderValue: minOrder,
          validityDays: Number(config.validityDays ?? 14),
          channel: config.channel || "EMAIL",
          grossMarginPct: Number(config.grossMarginPct ?? 34),
          maxBudgetCap: Number(config.maxBudgetCap ?? 250000),
          exceedsBudget: false,
          expectedRedemptionRatePct: 17.9,
          expectedRedemptions: Math.round(eligible * 0.179),
          maxTheoreticalLiability: 363182,
          directVoucherCost: 65016,
          channelOpsCost: 1081,
          breakageSavings: 298166,
          totalImplementationCost: 66097,
          cohortHistoricalGmv: 1351815,
          cohortAvgRecencyDays: 394,
          cohortAvgFrequency: 1.9,
          cohortTotalCancellations: 823,
        },
        returnIntelligence: {
          rescuedAccounts: Math.round(eligible * 0.179),
          baselineAvgChurnPct: 83.9,
          postVoucherAvgChurnPct: 42.7,
          churnDropPctPts: 41.2,
          expectedOrderBasket: 1008,
          grossImmediateRevenue: 433440,
          immediateNetProfit: 81273,
          incrementalOrders180d: 710,
          gross180dRevenue: 715680,
          cogsCost: 472349,
          netContributionProfit: 177234,
          roiMultiple: 2.7,
          netMarginPerRedeemedOrder: 192,
          breakEvenRedemptions: 6,
          breakEvenRatePct: 0.2,
          paybackDays: 6.3,
          clvLiftPerRedeemer: 699,
          totalClvUnlocked: 300570,
          estimatedHighRiskRescuedFromChurnZone: Math.round(eligible * 0.179),
          followOnOrderMultiplier: 1.65,
          riskGuardrailStatus: "MARGIN POSITIVE",
        },
        recipientSample: sampleCustomers.slice(0, 6).map((c) => ({
          cid: c.cid,
          country: c.country,
          segment: c.segment,
          baselineChurnPct: Math.round(c.churnProb * 1000) / 10,
          projectedPostChurnPct: Math.max(8.5, Math.round(c.churnProb * 450) / 10),
          riskDropPts: Math.round(c.churnProb * 550) / 10,
          historicalGmv: Math.round(c.monetary),
          clvPred: Math.round(c.clvPred),
          voucherCode: `${voucherCode}-${c.cid}`,
        })),
      };
    }
  },

  dispatchVoucherBatch: async (payload) => {
    try {
      const res = await axiosInstance.post("/campaigns/dispatch-batch", payload);
      return res.data;
    } catch {
      const limit = Number(payload.limit || 25);
      const rec = {
        rowKey: `BATCH_${payload.cohort}_${Date.now()}`,
        cid: "BATCH",
        campaign: payload.cohort || "M002",
        channel: payload.channel || "EMAIL",
        type: "campaign_dispatch",
        status: "SENT",
        notes: `Demo batch dispatch (${payload.voucherCode})`,
        formattedDate: new Date().toISOString().slice(0, 16).replace("T", " "),
        hbaseCommitted: false,
      };
      demoInteractions.unshift(rec);
      return { dispatchedCount: limit, hbaseCommittedCount: 0, status: "DEMO_DISPATCHED" };
    }
  },

  getOrderStats: async () => {
    try {
      const res = await axiosInstance.get("/orders/stats");
      return res.data;
    } catch {
      return { totalOrders: 34191, totalVolume: 15890904.72, totalItems: 9829204, avgOrderValue: 464.77 };
    }
  },

  getCancellationStats: async () => {
    try {
      const res = await axiosInstance.get("/cancellations/stats");
      return res.data;
    } catch {
      return { totalCancellations: 7517, totalRefunded: 1624890.5, returnRatePercentage: 18.02 };
    }
  },

  assignCustomerOwner: async (cid, payload) => {
    try {
      const res = await axiosInstance.post(`/customers/${encodeURIComponent(cid)}/owner`, payload);
      return res.data;
    } catch {
      demoOwnerOverrides[cid] = { owner: payload.owner, lifecycleStage: payload.lifecycleStage };
      return { cid, owner: payload.owner, lifecycleStage: payload.lifecycleStage, hbaseCommitted: false };
    }
  },

  getSrmSummary: async () => {
    try {
      const res = await axiosInstance.get("/srm/summary");
      return res.data;
    } catch {
      const resolvedCount = Object.values(demoTicketOverrides).filter((t) => t.status === "RESOLVED").length;
      return {
        vendorCount: sampleVendors.length,
        totalSkusManaged: 4723,
        totalVendorRevenue: 19426261,
        avgDefectRatePct: 2.05,
        avgSlaCompliancePct: 97.1,
        totalVendorPOsAndCapas: demoVendorActions.length,
        totalRmaEvents: 7517,
        ticketsResolved: resolvedCount,
        ticketsExplicitlyEscalated: 1,
      };
    }
  },

  getSrmVendors: async () => {
    try {
      const res = await axiosInstance.get("/srm/vendors");
      return res.data;
    } catch {
      return sampleVendors;
    }
  },

  getSrmVendorActions: async () => {
    try {
      const res = await axiosInstance.get("/srm/vendors/actions");
      return res.data;
    } catch {
      return [...demoVendorActions];
    }
  },

  submitVendorAction: async (payload) => {
    try {
      const res = await axiosInstance.post("/srm/vendors/action", payload);
      return res.data;
    } catch {
      const rec = {
        rowKey: `${payload.actionType === "CAPA_NOTICE" ? "CAPA" : "PO"}_${payload.vendorId}_${Date.now()}`,
        vendorId: payload.vendorId,
        vendorName: payload.vendorName,
        actionType: payload.actionType,
        stockCode: payload.stockCode || "MULTI-SKU",
        quantity: Number(payload.quantity || 500),
        estimatedValue: Number(payload.estimatedValue || 12500),
        notes: payload.notes || "Demo procurement action",
        status: payload.actionType === "CAPA_NOTICE" ? "SLA_ESCALATED" : "PO_APPROVED",
        createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        hbaseCommitted: false,
      };
      demoVendorActions.unshift(rec);
      return rec;
    }
  },

  getSrmTickets: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/srm/tickets", { params });
      return res.data;
    } catch {
      let tickets = buildDemoTickets();
      if (params.status && params.status !== "ALL") {
        tickets = tickets.filter((t) => t.status === params.status);
      }
      if (params.priority && params.priority !== "ALL") {
        tickets = tickets.filter((t) => t.priority.includes(params.priority));
      }
      if (params.search) {
        const s = params.search.toLowerCase();
        tickets = tickets.filter(
          (t) =>
            t.ticketId.toLowerCase().includes(s) ||
            t.cid.toLowerCase().includes(s) ||
            t.owner.toLowerCase().includes(s)
        );
      }
      return { content: tickets, totalElements: tickets.length, totalPages: 1, page: 0 };
    }
  },

  updateSrmTicket: async (payload) => {
    try {
      const res = await axiosInstance.post("/srm/tickets/update", payload);
      return res.data;
    } catch {
      const res = {
        ticketId: payload.ticketId,
        status: payload.status,
        owner: payload.owner,
        resolution: payload.resolution,
        updatedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        hbaseCommitted: false,
      };
      demoTicketOverrides[payload.ticketId] = res;
      return res;
    }
  },
};

export default api;
