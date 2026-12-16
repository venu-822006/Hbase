// Complete live-schema fallback & demo dataset matching Apache HBase, Spark ETL, and Spark MLlib outputs
export const pipelineSummary = {
  customers: 5721,
  orders: 34191,
  cancellations: 7517,
  totalRevenue: 15890904.72,
  avgOrderValue: 464.77,
  highChurnRiskCount: 2402,
  totalPredictedSpend: 6625800,
  avgPredictedSpend: 1158,
  mlMetrics: {
    auc: 0.7784,
    r2: 0.2739,
    trainingCustomers: 4866,
    churnRate: "50.1%",
    cutoffDate: "2011-05-18",
    maxDate: "2011-11-14",
  },
  monthlyRevenue: [
    { month: "2009-12", revenue: 683400 },
    { month: "2010-01", revenue: 592300 },
    { month: "2010-02", revenue: 531200 },
    { month: "2010-03", revenue: 724800 },
    { month: "2010-04", revenue: 618900 },
    { month: "2010-05", revenue: 642100 },
    { month: "2010-06", revenue: 673400 },
    { month: "2010-07", revenue: 612000 },
    { month: "2010-08", revenue: 638200 },
    { month: "2010-09", revenue: 843100 },
    { month: "2010-10", revenue: 1023400 },
    { month: "2010-11", revenue: 1198500 },
    { month: "2010-12", revenue: 984200 },
    { month: "2011-01", revenue: 612400 },
    { month: "2011-02", revenue: 524100 },
    { month: "2011-03", revenue: 732900 },
    { month: "2011-04", revenue: 589400 },
    { month: "2011-05", revenue: 789200 },
    { month: "2011-06", revenue: 723100 },
    { month: "2011-07", revenue: 694500 },
    { month: "2011-08", revenue: 742800 },
    { month: "2011-09", revenue: 1045200 },
    { month: "2011-10", revenue: 1142900 },
    { month: "2011-11", revenue: 874530 },
  ],
  customersByCountry: [
    { country: "United Kingdom", customers: 4982 },
    { country: "Germany", customers: 107 },
    { country: "France", customers: 95 },
    { country: "Spain", customers: 31 },
    { country: "Netherlands", customers: 23 },
    { country: "Belgium", customers: 29 },
    { country: "Switzerland", customers: 22 },
    { country: "Portugal", customers: 20 },
    { country: "Australia", customers: 15 },
    { country: "Italy", customers: 17 },
  ],
  segmentDistribution: [
    { segment: "Low value", count: 1776, avgSpend: 330, color: "#f59e0b" },
    { segment: "Regular", count: 1416, avgSpend: 639, color: "#2563eb" },
    { segment: "Loyal", count: 1634, avgSpend: 707, color: "#10b981" },
    { segment: "Premium", count: 895, avgSpend: 4445, color: "#8b5cf6" },
  ],
  source: "Enterprise Customer Lake (Live Stream)",
  retrievedAt: new Date().toISOString(),
};

export const sampleCustomers = [
  { customer_id: "C014095", cid: "C014095", country: "United Kingdom", segment: "Low value", churn_prob: 0.9949, churnProb: 0.9949, clv_pred: 0.0, clvPred: 0.0, recency: 696, frequency: 1, monetary: 2.95, cancellations: 0, first_order_date: "2009-12-17", firstOrderDate: "2009-12-17", campaign: "M002", recommendedCampaign: "M002 (Win-back discount)", owner: "Priya Nair", lifecycleStage: "Executive Save" },
  { customer_id: "C015999", cid: "C015999", country: "United Kingdom", segment: "Low value", churn_prob: 0.9924, churnProb: 0.9924, clv_pred: 0.0, clvPred: 0.0, recency: 709, frequency: 1, monetary: 20.4, cancellations: 0, first_order_date: "2009-12-04", firstOrderDate: "2009-12-04", campaign: "M002", recommendedCampaign: "M002 (Win-back discount)", owner: "Priya Nair", lifecycleStage: "Save Queue" },
  { customer_id: "C018115", cid: "C018115", country: "United Kingdom", segment: "Low value", churn_prob: 0.988, churnProb: 0.988, clv_pred: 0.0, clvPred: 0.0, recency: 410, frequency: 1, monetary: 94.0, cancellations: 0, first_order_date: "2009-12-20", firstOrderDate: "2009-12-20", campaign: "M002", recommendedCampaign: "M002 (Win-back discount)", owner: "Arjun Mehta", lifecycleStage: "Save Queue" },
  { customer_id: "C012350", cid: "C012350", country: "Norway", segment: "Regular", churn_prob: 0.8311, churnProb: 0.8311, clv_pred: 124.5, clvPred: 124.5, recency: 310, frequency: 1, monetary: 334.4, cancellations: 0, first_order_date: "2011-02-02", firstOrderDate: "2011-02-02", campaign: "M002", recommendedCampaign: "M002 (Win-back discount)", owner: "Elena Rostova", lifecycleStage: "Save Queue" },
  { customer_id: "C012349", cid: "C012349", country: "Italy", segment: "Low value", churn_prob: 0.7805, churnProb: 0.7805, clv_pred: 665.36, clvPred: 665.36, recency: 381, frequency: 2, monetary: 2221.14, cancellations: 1, first_order_date: "2010-04-29", firstOrderDate: "2010-04-29", campaign: "M002", recommendedCampaign: "M002 (Win-back discount)", owner: "David Kim", lifecycleStage: "Save Queue" },
  { customer_id: "C012748", cid: "C012748", country: "United Kingdom", segment: "Regular", churn_prob: 0.4512, churnProb: 0.4512, clv_pred: 1420.0, clvPred: 1420.0, recency: 125, frequency: 4, monetary: 1320.5, cancellations: 1, first_order_date: "2010-03-11", firstOrderDate: "2010-03-11", campaign: "M003", recommendedCampaign: "M003 (Seasonal sale)", owner: "Arjun Mehta", lifecycleStage: "Watchlist" },
  { customer_id: "C012346", cid: "C012346", country: "United Kingdom", segment: "Premium", churn_prob: 0.3907, churnProb: 0.3907, clv_pred: 4379.48, clvPred: 4379.48, recency: 299, frequency: 3, monetary: 77352.96, cancellations: 5, first_order_date: "2010-03-02", firstOrderDate: "2010-03-02", campaign: "M001", recommendedCampaign: "M003 (Seasonal sale)", owner: "David Kim", lifecycleStage: "VIP Concierge" },
  { customer_id: "C012348", cid: "C012348", country: "Finland", segment: "Loyal", churn_prob: 0.2687, churnProb: 0.2687, clv_pred: 397.12, clvPred: 397.12, recency: 49, frequency: 5, monetary: 1658.4, cancellations: 0, first_order_date: "2010-09-27", firstOrderDate: "2010-09-27", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Elena Rostova", lifecycleStage: "Expansion Ready" },
  { customer_id: "C012352", cid: "C012352", country: "Norway", segment: "Loyal", churn_prob: 0.2114, churnProb: 0.2114, clv_pred: 1540.2, clvPred: 1540.2, recency: 36, frequency: 9, monetary: 2506.04, cancellations: 3, first_order_date: "2010-11-12", firstOrderDate: "2010-11-12", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Priya Nair", lifecycleStage: "Expansion Ready" },
  { customer_id: "C012356", cid: "C012356", country: "Portugal", segment: "Loyal", churn_prob: 0.1845, churnProb: 0.1845, clv_pred: 2890.1, clvPred: 2890.1, recency: 22, frequency: 6, monetary: 5410.2, cancellations: 0, first_order_date: "2010-10-15", firstOrderDate: "2010-10-15", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Arjun Mehta", lifecycleStage: "Expansion Ready" },
  { customer_id: "C012347", cid: "C012347", country: "Iceland", segment: "Loyal", churn_prob: 0.1492, churnProb: 0.1492, clv_pred: 2431.25, clvPred: 2431.25, recency: 13, frequency: 7, monetary: 4696.71, cancellations: 0, first_order_date: "2010-10-31", firstOrderDate: "2010-10-31", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "David Kim", lifecycleStage: "Expansion Ready" },
  { customer_id: "C017841", cid: "C017841", country: "United Kingdom", segment: "Premium", churn_prob: 0.0421, churnProb: 0.0421, clv_pred: 8940.0, clvPred: 8940.0, recency: 5, frequency: 124, monetary: 40991.57, cancellations: 12, first_order_date: "2009-12-01", firstOrderDate: "2009-12-01", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Priya Nair", lifecycleStage: "VIP Concierge" },
  { customer_id: "C014911", cid: "C014911", country: "EIRE", segment: "Premium", churn_prob: 0.021, churnProb: 0.021, clv_pred: 9540.2, clvPred: 9540.2, recency: 2, frequency: 201, monetary: 143825.06, cancellations: 18, first_order_date: "2009-12-01", firstOrderDate: "2009-12-01", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Elena Rostova", lifecycleStage: "VIP Concierge" },
  { customer_id: "C014646", cid: "C014646", country: "Netherlands", segment: "Premium", churn_prob: 0.015, churnProb: 0.015, clv_pred: 12840.5, clvPred: 12840.5, recency: 3, frequency: 74, monetary: 280206.02, cancellations: 4, first_order_date: "2009-12-03", firstOrderDate: "2009-12-03", campaign: "M004", recommendedCampaign: "M004 (Loyalty rewards)", owner: "Arjun Mehta", lifecycleStage: "VIP Concierge" },
];

export const sampleOrders = [
  { invoice: "581498", cid: "C014911", customer_id: "C014911", ts14: "20111112102200", formattedDate: "2011-11-12 10:22", date: "2011-11-12 10:22", amount: 1420.0, items: 88, status: "COMPLETED" },
  { invoice: "581240", cid: "C012347", customer_id: "C012347", ts14: "20111110164000", formattedDate: "2011-11-10 16:40", date: "2011-11-10 16:40", amount: 840.25, items: 45, status: "COMPLETED" },
  { invoice: "574892", cid: "C014646", customer_id: "C014646", ts14: "20111104121500", formattedDate: "2011-11-04 12:15", date: "2011-11-04 12:15", amount: 4890.5, items: 340, status: "COMPLETED" },
  { invoice: "567421", cid: "C017841", customer_id: "C017841", ts14: "20110918142000", formattedDate: "2011-09-18 14:20", date: "2011-09-18 14:20", amount: 2315.4, items: 120, status: "COMPLETED" },
  { invoice: "529344", cid: "C012349", customer_id: "C012349", ts14: "20101028082300", formattedDate: "2010-10-28 08:23", date: "2010-10-28 08:23", amount: 1152.62, items: 518, status: "COMPLETED" },
  { invoice: "513774", cid: "C012346", customer_id: "C012346", ts14: "20100628135300", formattedDate: "2010-06-28 13:53", date: "2010-06-28 13:53", amount: 142.31, items: 19, status: "COMPLETED" },
  { invoice: "499763", cid: "C012346", customer_id: "C012346", ts14: "20100302130800", formattedDate: "2010-03-02 13:08", date: "2010-03-02 13:08", amount: 27.05, items: 5, status: "COMPLETED" },
  { invoice: "491642", cid: "C014095", customer_id: "C014095", ts14: "20091217110400", formattedDate: "2009-12-17 11:04", date: "2009-12-17 11:04", amount: 2.95, items: 1, status: "COMPLETED" },
];

export const sampleCancellations = [
  { invoice: "C541433", cid: "C012346", customer_id: "C012346", ts14: "20110118101700", formattedDate: "2011-01-18 10:17", date: "2011-01-18 10:17", amount: -77183.6, reason: "Bulk wholesale order reversal" },
  { invoice: "C538341", cid: "C014911", customer_id: "C014911", ts14: "20101210140300", formattedDate: "2010-12-10 14:03", date: "2010-12-10 14:03", amount: -210.4, reason: "Over-shipment refund" },
  { invoice: "C536379", cid: "C017841", customer_id: "C017841", ts14: "20101201094100", formattedDate: "2010-12-01 09:41", date: "2010-12-01 09:41", amount: -85.0, reason: "Wrong specification ordered" },
  { invoice: "C529345", cid: "C012349", customer_id: "C012349", ts14: "20101028091000", formattedDate: "2010-10-28 09:10", date: "2010-10-28 09:10", amount: -320.5, reason: "Damaged in transit" },
  { invoice: "C513775", cid: "C012346", customer_id: "C012346", ts14: "20100628140200", formattedDate: "2010-06-28 14:02", date: "2010-06-28 14:02", amount: -142.31, reason: "Customer return / cancelled item" },
];

export const campaignsCatalogue = [
  { id: "M001", campaign_id: "M001", name: "Welcome offer", channel: "email", rule: "New customers after first order", targetCount: 1855, cohortProjectedClv: 1482000, status: "ACTIVE" },
  { id: "M002", campaign_id: "M002", name: "Win-back discount", channel: "email", rule: "Churn probability 60% or higher", targetCount: 2402, cohortProjectedClv: 964200, status: "RUNNING" },
  { id: "M003", campaign_id: "M003", name: "Seasonal sale", channel: "web", rule: "All active customers", targetCount: 1855, cohortProjectedClv: 2145000, status: "SCHEDULED" },
  { id: "M004", campaign_id: "M004", name: "Loyalty rewards", channel: "email", rule: "Loyal or Premium segment with churn probability below 30%", targetCount: 1492, cohortProjectedClv: 4128000, status: "ACTIVE" },
];

export const sampleOffers = [
  { cid: "C014095", customer_id: "C014095", country: "United Kingdom", segment: "Low value", churnProb: 0.9949, churn_prob: 0.9949, campaign: "M002", offer: "15% Win-back voucher (APEXM002)" },
  { cid: "C015999", customer_id: "C015999", country: "United Kingdom", segment: "Low value", churnProb: 0.9924, churn_prob: 0.9924, campaign: "M002", offer: "15% Win-back voucher (APEXM002)" },
  { cid: "C012350", customer_id: "C012350", country: "Norway", segment: "Regular", churnProb: 0.8311, churn_prob: 0.8311, campaign: "M002", offer: "15% Win-back voucher (APEXM002)" },
  { cid: "C012349", customer_id: "C012349", country: "Italy", segment: "Low value", churnProb: 0.7805, churn_prob: 0.7805, campaign: "M002", offer: "15% Win-back voucher (APEXM002)" },
  { cid: "C012348", customer_id: "C012348", country: "Finland", segment: "Loyal", churnProb: 0.2687, churn_prob: 0.2687, campaign: "M004", offer: "VIP Loyalty Platinum Concierge" },
  { cid: "C012352", customer_id: "C012352", country: "Norway", segment: "Loyal", churnProb: 0.2114, churn_prob: 0.2114, campaign: "M004", offer: "VIP Loyalty Platinum Concierge" },
  { cid: "C012347", customer_id: "C012347", country: "Iceland", segment: "Loyal", churnProb: 0.1492, churn_prob: 0.1492, campaign: "M004", offer: "VIP Loyalty Platinum Concierge" },
  { cid: "C017841", customer_id: "C017841", country: "United Kingdom", segment: "Premium", churnProb: 0.0421, churn_prob: 0.0421, campaign: "M004", offer: "VIP Loyalty Platinum Concierge" },
  { cid: "C014646", customer_id: "C014646", country: "Netherlands", segment: "Premium", churnProb: 0.015, churn_prob: 0.015, campaign: "M004", offer: "VIP Loyalty Platinum Concierge" },
];

export const sampleInteractions = [
  { rowKey: "C012346_20261216112112_M002", cid: "C012346", campaign: "M002", channel: "CONCIERGE", type: "campaign_dispatch", status: "SENT", notes: "RMA Recovery Credit (RMA-C541433-C012346): RMA replacement authorized", formattedDate: "2026-12-16 11:21", hbaseCommitted: true },
  { rowKey: "C014095_20261216111658_M002", cid: "C014095", campaign: "M002", channel: "EMAIL", type: "campaign_dispatch", status: "SENT", notes: "Executive Save 15% Win-back voucher dispatched", formattedDate: "2026-12-16 11:16", hbaseCommitted: true },
  { rowKey: "C015999_20261216104210_M002", cid: "C015999", campaign: "M002", channel: "EMAIL", type: "campaign_dispatch", status: "SENT", notes: "Voucher APEXM002 batch win-back dispatch", formattedDate: "2026-12-16 10:42", hbaseCommitted: true },
  { rowKey: "C014646_20261216095519_M004", cid: "C014646", campaign: "M004", channel: "EMAIL", type: "campaign_dispatch", status: "SENT", notes: "VIP Platinum Concierge quarterly rebate invite", formattedDate: "2026-12-16 09:55", hbaseCommitted: true },
];

export const sampleProducts = [
  { stockCode: "22423", description: "REGENCY CAKESTAND 3 TIER", category: "Kitchen & Dining", avgPrice: 12.75, unitsSold: 24910, unitsCancelled: 842, totalRevenue: 317602.5, orderCount: 3824, cancelCount: 118, customerCount: 1412, cancellationRate: 0.0299 },
  { stockCode: "85123A", description: "WHITE HANGING HEART T-LIGHT HOLDER", category: "Decor & Lighting", avgPrice: 2.95, unitsSold: 96320, unitsCancelled: 2140, totalRevenue: 284144.0, orderCount: 5412, cancelCount: 121, customerCount: 1984, cancellationRate: 0.0219 },
  { stockCode: "85099B", description: "JUMBO BAG RED RETROSPOT", category: "Bags & Accessories", avgPrice: 2.08, unitsSold: 94180, unitsCancelled: 1320, totalRevenue: 195894.4, orderCount: 3421, cancelCount: 54, customerCount: 1280, cancellationRate: 0.0155 },
  { stockCode: "47566", description: "PARTY BUNTING", category: "Gifts & Seasonal", avgPrice: 4.95, unitsSold: 38420, unitsCancelled: 490, totalRevenue: 190179.0, orderCount: 2840, cancelCount: 38, customerCount: 1150, cancellationRate: 0.0132 },
  { stockCode: "84879", description: "ASSORTED COLOUR BIRD ORNAMENT", category: "Home & Living", avgPrice: 1.69, unitsSold: 81490, unitsCancelled: 610, totalRevenue: 137718.1, orderCount: 2790, cancelCount: 29, customerCount: 1090, cancellationRate: 0.0103 },
  { stockCode: "23843", description: "PAPER CRAFT , LITTLE BIRDIE", category: "Stationery & Craft", avgPrice: 2.08, unitsSold: 80995, unitsCancelled: 195, totalRevenue: 168469.6, orderCount: 1210, cancelCount: 12, customerCount: 640, cancellationRate: 0.0098 },
  { stockCode: "M", description: "Manual", category: "General Merchandise", avgPrice: 392.0, unitsSold: 7450, unitsCancelled: 5297, totalRevenue: 338608.65, orderCount: 758, cancelCount: 485, customerCount: 420, cancellationRate: 0.3902 },
  { stockCode: "22086", description: "PAPER CHAIN KIT 50'S CHRISTMAS", category: "Gifts & Seasonal", avgPrice: 2.95, unitsSold: 31200, unitsCancelled: 410, totalRevenue: 92040.0, orderCount: 1840, cancelCount: 28, customerCount: 840, cancellationRate: 0.015 },
];

export const sampleProductSummary = {
  totalSkus: 4723,
  totalUnitsSold: 10665012,
  totalUnitsCancelled: 895190,
  totalRevenue: 19426261.29,
  avgPrice: 8.65,
  topCategory: "General Merchandise",
  categories: [
    { category: "General Merchandise", skuCount: 1661, totalRevenue: 6252095.43, unitsSold: 3021481 },
    { category: "Decor & Lighting", skuCount: 1102, totalRevenue: 3842110.2, unitsSold: 2210400 },
    { category: "Kitchen & Dining", skuCount: 648, totalRevenue: 2984320.5, unitsSold: 1582100 },
    { category: "Bags & Accessories", skuCount: 482, totalRevenue: 2310480.1, unitsSold: 1490200 },
    { category: "Home & Living", skuCount: 390, totalRevenue: 1842110.8, unitsSold: 1020400 },
    { category: "Gifts & Seasonal", skuCount: 274, totalRevenue: 1324190.0, unitsSold: 790210 },
    { category: "Stationery & Craft", skuCount: 166, totalRevenue: 870954.26, unitsSold: 550221 },
  ],
};

export const sampleVendors = [
  { vendorId: "VND-107", vendorName: "Summit General Merchandise Supply", hqLocation: "Rotterdam, NL", vendorOwner: "Arjun Mehta", contractTier: "Global Aggregator", leadTimeDays: 14, category: "General Merchandise", skuCount: 1661, unitsSold: 3021481, unitsReturned: 248086, totalRevenue: 6252095.43, defectRatePct: 2.44, slaCompliancePct: 96.6, healthGrade: "A Healthy", activeActions: 1, topRiskSkus: [sampleProducts[6]] },
  { vendorId: "VND-101", vendorName: "Lumina Decor & Lighting Ltd.", hqLocation: "Birmingham, UK", vendorOwner: "Priya Nair", contractTier: "Tier-1 Strategic", leadTimeDays: 7, category: "Decor & Lighting", skuCount: 1102, unitsSold: 2210400, unitsReturned: 84210, totalRevenue: 3842110.2, defectRatePct: 1.92, slaCompliancePct: 97.3, healthGrade: "A+ Optimal", activeActions: 1, topRiskSkus: [sampleProducts[1]] },
  { vendorId: "VND-102", vendorName: "Heritage Kitchen & Tabletop Co.", hqLocation: "Sheffield, UK", vendorOwner: "Arjun Mehta", contractTier: "Tier-1 Strategic", leadTimeDays: 9, category: "Kitchen & Dining", skuCount: 648, unitsSold: 1582100, unitsReturned: 61420, totalRevenue: 2984320.5, defectRatePct: 2.38, slaCompliancePct: 96.7, healthGrade: "A Healthy", activeActions: 1, topRiskSkus: [sampleProducts[0]] },
  { vendorId: "VND-103", vendorName: "Meridian Bags & Carry Goods", hqLocation: "Manchester, UK", vendorOwner: "Elena Rostova", contractTier: "Preferred Partner", leadTimeDays: 11, category: "Bags & Accessories", skuCount: 482, unitsSold: 1490200, unitsReturned: 42100, totalRevenue: 2310480.1, defectRatePct: 1.75, slaCompliancePct: 97.6, healthGrade: "A+ Optimal", activeActions: 0, topRiskSkus: [sampleProducts[2]] },
  { vendorId: "VND-104", vendorName: "Hearth & Home Living Supply", hqLocation: "Leeds, UK", vendorOwner: "David Kim", contractTier: "Tier-1 Strategic", leadTimeDays: 8, category: "Home & Living", skuCount: 390, unitsSold: 1020400, unitsReturned: 31200, totalRevenue: 1842110.8, defectRatePct: 1.88, slaCompliancePct: 97.4, healthGrade: "A+ Optimal", activeActions: 0, topRiskSkus: [sampleProducts[4]] },
  { vendorId: "VND-106", vendorName: "Solstice Seasonal & Gifting Corp", hqLocation: "London, UK", vendorOwner: "Elena Rostova", contractTier: "Seasonal Contract", leadTimeDays: 10, category: "Gifts & Seasonal", skuCount: 274, unitsSold: 790210, unitsReturned: 24910, totalRevenue: 1324190.0, defectRatePct: 2.1, slaCompliancePct: 97.1, healthGrade: "A+ Optimal", activeActions: 0, topRiskSkus: [sampleProducts[3], sampleProducts[7]] },
  { vendorId: "VND-105", vendorName: "Albion Stationery & Craft Works", hqLocation: "Bristol, UK", vendorOwner: "Priya Nair", contractTier: "Approved Vendor", leadTimeDays: 12, category: "Stationery & Craft", skuCount: 166, unitsSold: 550221, unitsReturned: 14210, totalRevenue: 870954.26, defectRatePct: 1.85, slaCompliancePct: 97.4, healthGrade: "A+ Optimal", activeActions: 0, topRiskSkus: [sampleProducts[5]] },
];

export const sampleVendorActions = [
  { rowKey: "PO_VND-102_20261216111658", vendorId: "VND-102", vendorName: "Heritage Kitchen & Tabletop Co.", actionType: "PURCHASE_ORDER", stockCode: "22423", quantity: 600, estimatedValue: 18500, notes: "Q4 peak holiday replenishment approved", status: "PO_APPROVED", createdAt: "2026-12-16 11:16", hbaseCommitted: true },
  { rowKey: "CAPA_VND-107_20261216102014", vendorId: "VND-107", vendorName: "Summit General Merchandise Supply", actionType: "CAPA_NOTICE", stockCode: "M", quantity: 250, estimatedValue: 9400, notes: "Quality CAPA review for elevated manual adjustment returns", status: "SLA_ESCALATED", createdAt: "2026-12-16 10:20", hbaseCommitted: true },
  { rowKey: "PO_VND-101_20261216093005", vendorId: "VND-101", vendorName: "Lumina Decor & Lighting Ltd.", actionType: "PURCHASE_ORDER", stockCode: "85123A", quantity: 1200, estimatedValue: 24000, notes: "Top seller safety stock restock (7-day SLA)", status: "PO_APPROVED", createdAt: "2026-12-16 09:30", hbaseCommitted: true },
];

export const sampleSegments = [
  { name: "Low value", count: 1776, color: "#94a3b8", description: "Infrequent or lower-spend buyers, sensitive to churn.", avgMonetary: 550, avgChurnProb: 0.884, avgRecencyDays: 459, avgPredictedSpend: 330 },
  { name: "Regular", count: 1416, color: "#2563eb", description: "Steady repeat buyers with moderate spend.", avgMonetary: 1320, avgChurnProb: 0.511, avgRecencyDays: 142, avgPredictedSpend: 639 },
  { name: "Loyal", count: 1634, color: "#10b981", description: "Frequent orders with strong retention stability.", avgMonetary: 2640, avgChurnProb: 0.214, avgRecencyDays: 48, avgPredictedSpend: 707 },
  { name: "Premium", count: 895, color: "#8b5cf6", description: "Top-decile wholesale & VIP buyers.", avgMonetary: 11420, avgChurnProb: 0.089, avgRecencyDays: 19, avgPredictedSpend: 4445 },
];

export const sampleModelParams = {
  features: ["recency", "frequency", "monetary", "aov", "tenure", "cancellations"],
  scaler_mean: [163.15289765721317, 1.4338018846596146, 6.667563893708818, 5.614681143707827, 345.64570489108075, 0.46582847833153784],
  scaler_std: [137.00313215685958, 0.7472389722265291, 1.3289762467629793, 0.7367717811970134, 151.87630548433438, 0.6540848566116311],
  churn_model: { type: "LogisticRegression", intercept: 0.04004666029671319, coefficients: [0.6734370086588298, -0.06342221852532143, -1.1934299400904291, 0.45141891369793935, 0.15504335776724826, -0.04940210574540398], auc: 0.7784 },
  spend_model: { type: "LinearRegression", intercept: 822.563971485961, coefficients: [395.5819937463465, 12914.561346305813, -15167.700533686626, 9338.841879432199, -588.5212532292453, -78.94221573847686], r2: 0.2739 },
  segments: ["Low value", "Regular", "Loyal", "Premium"],
  cutoff_date: "2011-05-18",
  now_date: "2011-11-14",
  customers_count: 5721,
};

export const sampleWarehouseLineage = {
  clusterStatus: "UP",
  hdfsUri: "hdfs://localhost:9000",
  zookeeperQuorum: "localhost:2181",
  totalDatasets: 8,
  totalRecordsAcrossTiers: 1050550,
  totalStorageEstimate: "175.4 MB",
  datasets: [
    { id: "ds-raw-transactions", name: "Raw Retail Transactions", tier: "Bronze / Ingestion", storage: "Hadoop HDFS (/crm/data/raw/online_retail.csv)", recordCount: 988278, size: "84.2 MB", format: "CSV (Multi-year Invoices)", schema: "Invoice, StockCode, Description, Quantity, InvoiceDate, Price, Customer ID, Country", description: "Complete raw transaction log from UCI Machine Learning Repository." },
    { id: "ds-customer-profiles", name: "Customer Profiles Dimension", tier: "Silver / Dimension", storage: "Apache HBase (crm_customer) + HDFS", recordCount: 5721, size: "187 KB", format: "HBase Column Families: profile, ml", schema: "cid [RowKey], profile:country, profile:first_order_date, ml:churn_prob, ml:clv_pred, ml:segment", description: "Deduplicated customer dimension indexed by CID with ML predictions." },
    { id: "ds-orders-facts", name: "Settled Invoiced Orders", tier: "Silver / Fact", storage: "Apache HBase (crm_orders) + HDFS", recordCount: 34191, size: "1.38 MB", format: "HBase Column Family: info", schema: "cid#timestamp#invoice [RowKey], info:cid, info:ts14, info:invoice, info:amount, info:items", description: "Settled order facts with composite row keys." },
    { id: "ds-cancellations-friction", name: "Returns & Cancellation Friction", tier: "Silver / Fact", storage: "Apache HBase (crm_cancellations) + HDFS", recordCount: 7517, size: "267 KB", format: "HBase Column Family: info", schema: "cid#timestamp#invoice [RowKey], info:cid, info:ts14, info:invoice, info:amount", description: "Negative transaction return events used in churn modeling." },
    { id: "ds-products-catalog", name: "Product & Merchandise Catalog", tier: "Silver / Dimension", storage: "HDFS (/crm/data/clean/products.csv)", recordCount: 4723, size: "408 KB", format: "Structured CSV & SKU Index", schema: "stock_code [PK], description, category, avg_price, units_sold, total_revenue, cancellation_rate", description: "Complete 4,723 SKU catalog with return diagnostics." },
    { id: "ds-campaign-playbooks", name: "Campaign Strategies & Playbooks", tier: "Gold / Configuration", storage: "Apache HBase (crm_campaign)", recordCount: 4, size: "2 KB", format: "HBase Column Family: detail", schema: "id [RowKey], detail:id, detail:name, detail:channel, detail:rule", description: "Automated retention interventions (M001-M004)." },
    { id: "ds-interactions-log", name: "Live Interactions & Campaign Dispatches", tier: "Gold / Closed-Loop Telemetry", storage: "Apache HBase (crm_interaction)", recordCount: 5395, size: "164 KB", format: "HBase Column Family: activity", schema: "cid_timestamp_campaign [RowKey], activity:type, activity:campaign, activity:channel, activity:notes, activity:status", description: "Closed-loop feedback log persisting dispatches to HBase." },
    { id: "ds-mllib-evaluations", name: "Spark MLlib Predictive Intelligence", tier: "Gold / Analytical ML", storage: "data/results.csv + metrics.txt", recordCount: 5721, size: "345 KB", format: "Scored Features & Weights", schema: "cid, country, segment, churn_prob, clv_pred, recency, frequency, monetary, cancellations", description: "Holdout Logistic Regression AUC 0.7784 & Linear Regression CLV R² 0.2739." },
  ],
};
