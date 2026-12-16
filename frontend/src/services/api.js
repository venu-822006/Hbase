import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

const api = {
  getSummary: async () => {
    try {
      const res = await axiosInstance.get("/dashboard/summary");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch dashboard summary:", err);
      return null;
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
          frequency: c.frequency ?? 0,
          first_order_date: c.first_order_date || c.firstOrderDate || "",
        }));
      }
      return data;
    } catch (err) {
      console.warn("Failed to fetch customers:", err);
      return { content: [], totalElements: 0, totalPages: 0, number: 0 };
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
    } catch (err) {
      console.warn("Failed to fetch orders:", err);
      return { content: [], totalElements: 0, totalPages: 0, number: 0 };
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
    } catch (err) {
      console.warn("Failed to fetch cancellations:", err);
      return { content: [], totalElements: 0, totalPages: 0, number: 0 };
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
          status: "ACTIVE",
        }));
      }
      return [];
    } catch (err) {
      console.warn("Failed to fetch campaigns:", err);
      return [];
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
          offer: o.offer || o.campaignName || "",
        }));
      }
      return data;
    } catch (err) {
      console.warn("Failed to fetch offers:", err);
      return { content: [], totalElements: 0, totalPages: 0 };
    }
  },

  getMlOverview: async () => {
    try {
      const res = await axiosInstance.get("/ml/overview");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch ML overview:", err);
      return null;
    }
  },

  getSegments: async () => {
    try {
      const res = await axiosInstance.get("/ml/segments");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch ML segments:", err);
      return [];
    }
  },

  getModelParams: async () => {
    try {
      const res = await axiosInstance.get("/ml/model-params");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch ML params:", err);
      return null;
    }
  },

  predictMl: async (params) => {
    const res = await axiosInstance.post("/ml/predict", params);
    return res.data;
  },

  retrainMl: async () => {
    try {
      const res = await axiosInstance.post("/ml/retrain");
      return res.data;
    } catch (err) {
      return {
        status: "ERROR",
        message: err.response?.data?.message || err.message || "Failed to trigger retraining",
      };
    }
  },

  getPipelineStatus: async () => {
    try {
      const res = await axiosInstance.get("/pipeline/status");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch pipeline status:", err);
      return null;
    }
  },

  triggerPipeline: async (action) => {
    const res = await axiosInstance.post(`/pipeline/${action}`);
    return res.data;
  },

  getTopChurnRisk: async (limit = 15) => {
    try {
      const res = await axiosInstance.get("/ml/churn-risk", { params: { limit } });
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch top churn risk accounts:", err);
      return [];
    }
  },

  dispatchCampaign: async (payload) => {
    const res = await axiosInstance.post("/campaigns/dispatch", payload);
    return res.data;
  },

  getInteractions: async (cid) => {
    try {
      const res = await axiosInstance.get("/campaigns/interactions", {
        params: cid ? { cid } : {},
      });
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch interactions:", err);
      return [];
    }
  },

  getCustomerById: async (id) => {
    try {
      const res = await axiosInstance.get(`/customers/${encodeURIComponent(id)}`);
      return res.data;
    } catch (err) {
      console.warn(`Failed to fetch customer ${id}:`, err);
      return null;
    }
  },

  generateCampaignOffers: async () => {
    const res = await axiosInstance.post("/campaigns/generate");
    return res.data;
  },

  getProducts: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/products", { params });
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch products:", err);
      return { content: [], totalElements: 0, totalPages: 0, page: 0 };
    }
  },

  getProduct: async (code) => {
    try {
      const res = await axiosInstance.get(`/products/${encodeURIComponent(code)}`);
      return res.data;
    } catch (err) {
      console.warn(`Failed to fetch product ${code}:`, err);
      return null;
    }
  },

  getProductSummary: async () => {
    try {
      const res = await axiosInstance.get("/products/summary");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch product summary:", err);
      return null;
    }
  },

  getProductCategories: async () => {
    try {
      const res = await axiosInstance.get("/products/categories");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch product categories:", err);
      return [];
    }
  },

  getWarehouseLineage: async () => {
    try {
      const res = await axiosInstance.get("/warehouse/lineage");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch warehouse lineage:", err);
      return null;
    }
  },

  inspectWarehouseDataset: async (datasetId, limit = 12) => {
    try {
      const res = await axiosInstance.get(`/warehouse/inspect/${encodeURIComponent(datasetId)}`, {
        params: { limit },
      });
      return res.data;
    } catch (err) {
      console.warn(`Failed to inspect dataset ${datasetId}:`, err);
      return null;
    }
  },

  probeHBaseRow: async (table, rowKey) => {
    try {
      const res = await axiosInstance.get("/warehouse/probe", {
        params: { table, rowKey },
      });
      return res.data;
    } catch (err) {
      console.warn("Failed to probe HBase row:", err);
      return null;
    }
  },

  predictMlReport: async (params) => {
    try {
      const res = await axiosInstance.post("/ml/report", params);
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch detailed ML report:", err);
      return null;
    }
  },

  getThresholdEval: async (threshold = 0.6) => {
    try {
      const res = await axiosInstance.get("/ml/threshold-eval", { params: { threshold } });
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch threshold eval:", err);
      return null;
    }
  },

  simulateVoucher: async (config) => {
    const res = await axiosInstance.post("/campaigns/simulate-voucher", config);
    return res.data;
  },

  dispatchVoucherBatch: async (payload) => {
    const res = await axiosInstance.post("/campaigns/dispatch-batch", payload);
    return res.data;
  },

  getOrderStats: async () => {
    try {
      const res = await axiosInstance.get("/orders/stats");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch order stats:", err);
      return null;
    }
  },

  getCancellationStats: async () => {
    try {
      const res = await axiosInstance.get("/cancellations/stats");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch cancellation stats:", err);
      return null;
    }
  },

  assignCustomerOwner: async (cid, payload) => {
    const res = await axiosInstance.post(`/customers/${encodeURIComponent(cid)}/owner`, payload);
    return res.data;
  },

  getSrmSummary: async () => {
    try {
      const res = await axiosInstance.get("/srm/summary");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch SRM summary:", err);
      return null;
    }
  },

  getSrmVendors: async () => {
    try {
      const res = await axiosInstance.get("/srm/vendors");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch SRM vendors:", err);
      return [];
    }
  },

  getSrmVendorActions: async () => {
    try {
      const res = await axiosInstance.get("/srm/vendors/actions");
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch SRM vendor actions:", err);
      return [];
    }
  },

  submitVendorAction: async (payload) => {
    const res = await axiosInstance.post("/srm/vendors/action", payload);
    return res.data;
  },

  getSrmTickets: async (params = {}) => {
    try {
      const res = await axiosInstance.get("/srm/tickets", { params });
      return res.data;
    } catch (err) {
      console.warn("Failed to fetch SRM tickets:", err);
      return { content: [], totalElements: 0, totalPages: 0, page: 0 };
    }
  },

  updateSrmTicket: async (payload) => {
    const res = await axiosInstance.post("/srm/tickets/update", payload);
    return res.data;
  },
};

export default api;
