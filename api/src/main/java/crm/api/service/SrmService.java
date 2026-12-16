package crm.api.service;

import org.apache.hadoop.hbase.TableName;
import org.apache.hadoop.hbase.client.*;
import org.apache.hadoop.hbase.util.Bytes;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

@Service
public class SrmService {

    private static final Logger log = LoggerFactory.getLogger(SrmService.class);

    private static final String VENDOR_PO_TABLE = "srm_vendor_po";
    private static final String TICKET_TABLE = "srm_service_ticket";

    private final CrmDataRepository repository;

    private final List<Map<String, Object>> vendorActionsLog = new CopyOnWriteArrayList<>();
    private final Map<String, Map<String, Object>> ticketOverrides = new ConcurrentHashMap<>();
    private volatile boolean srmSynced = false;

    @Autowired
    public SrmService(CrmDataRepository repository) {
        this.repository = repository;
    }

    private synchronized void ensureSrmInitialized() {
        if (srmSynced) return;
        srmSynced = true;
        syncSrmFromHBase();
    }

    public void syncSrmFromHBase() {
        Connection conn = repository.getHBaseConnection();
        if (conn != null && !conn.isClosed()) {

        // 1. Sync Vendor PO & CAPA actions
        if (repository.ensureTableExists(VENDOR_PO_TABLE, "po")) {
            vendorActionsLog.clear();
            try (Table t = conn.getTable(TableName.valueOf(VENDOR_PO_TABLE))) {
                Scan scan = new Scan().setLimit(200);
                try (ResultScanner scanner = t.getScanner(scan)) {
                    for (Result r : scanner) {
                        String rk = Bytes.toString(r.getRow());
                        if (rk == null) continue;
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("rowKey", rk);
                        item.put("vendorId", val(r, "po", "vendorId"));
                        item.put("vendorName", val(r, "po", "vendorName"));
                        item.put("actionType", val(r, "po", "actionType"));
                        item.put("stockCode", val(r, "po", "stockCode"));
                        item.put("quantity", parseInt(val(r, "po", "quantity"), 0));
                        item.put("estimatedValue", parseDouble(val(r, "po", "estimatedValue"), 0.0));
                        item.put("notes", val(r, "po", "notes"));
                        item.put("status", val(r, "po", "status"));
                        item.put("createdAt", val(r, "po", "createdAt"));
                        item.put("hbaseCommitted", true);
                        vendorActionsLog.add(item);
                    }
                }
            } catch (Exception e) {
                log.warn("Could not scan {}: {}", VENDOR_PO_TABLE, e.getMessage());
            }
        }

        // 2. Sync Service Ticket state overrides
        if (repository.ensureTableExists(TICKET_TABLE, "ticket")) {
            try (Table t = conn.getTable(TableName.valueOf(TICKET_TABLE))) {
                Scan scan = new Scan().setLimit(500);
                try (ResultScanner scanner = t.getScanner(scan)) {
                    for (Result r : scanner) {
                        String rk = Bytes.toString(r.getRow());
                        if (rk == null) continue;
                        Map<String, Object> ov = new LinkedHashMap<>();
                        ov.put("ticketId", rk);
                        ov.put("status", val(r, "ticket", "status"));
                        ov.put("owner", val(r, "ticket", "owner"));
                        ov.put("resolution", val(r, "ticket", "resolution"));
                        ov.put("updatedAt", val(r, "ticket", "updatedAt"));
                        ov.put("hbaseCommitted", true);
                        ticketOverrides.put(rk, ov);
                    }
                }
            } catch (Exception e) {
                log.warn("Could not scan {}: {}", TICKET_TABLE, e.getMessage());
            }
        }
        }

        // Seed starter corporate SRM workflow items if tables start fresh so PO/CAPA & Resolved SLA views are populated
        if (vendorActionsLog.isEmpty()) {
            submitVendorAction(Map.of(
                    "vendorId", "VND-101",
                    "vendorName", "Lumina Decor & Lighting Ltd.",
                    "actionType", "PURCHASE_ORDER",
                    "stockCode", "85123A",
                    "quantity", 1200,
                    "estimatedValue", 24000,
                    "notes", "Standard safety-stock replenishment (7d lead-time SLA)"
            ));
            submitVendorAction(Map.of(
                    "vendorId", "VND-107",
                    "vendorName", "Summit General Merchandise Supply",
                    "actionType", "CAPA_NOTICE",
                    "stockCode", "M",
                    "quantity", 250,
                    "estimatedValue", 9400,
                    "notes", "Automated defect CAPA review for manual adjustment returns"
            ));
        }
        if (ticketOverrides.isEmpty()) {
            updateServiceTicket(Map.of(
                    "ticketId", "RMA-C513775-C012346",
                    "cid", "C012346",
                    "status", "RESOLVED",
                    "owner", "David Kim",
                    "resolution", "VIP wholesale credit memo reconciled & account retained",
                    "issueCredit", false
            ));
        }
    }

    /**
     * Build live supplier scorecards directly from real 4,723 SKUs grouped by merchandise category.
     */
    public List<Map<String, Object>> getVendorScorecards() {
        ensureSrmInitialized();
        List<Map<String, Object>> products = repository.getAllProducts();

        Map<String, String[]> vendorMeta = new LinkedHashMap<>();
        vendorMeta.put("Decor & Lighting", new String[]{"VND-101", "Lumina Decor & Lighting Ltd.", "Birmingham, UK", "Priya Nair", "Tier-1 Strategic", "7"});
        vendorMeta.put("Kitchen & Dining", new String[]{"VND-102", "Heritage Kitchen & Tabletop Co.", "Sheffield, UK", "Arjun Mehta", "Tier-1 Strategic", "9"});
        vendorMeta.put("Bags & Accessories", new String[]{"VND-103", "Meridian Bags & Carry Goods", "Manchester, UK", "Elena Rostova", "Preferred Partner", "11"});
        vendorMeta.put("Home & Living", new String[]{"VND-104", "Hearth & Home Living Supply", "Leeds, UK", "David Kim", "Tier-1 Strategic", "8"});
        vendorMeta.put("Stationery & Craft", new String[]{"VND-105", "Albion Stationery & Craft Works", "Bristol, UK", "Priya Nair", "Approved Vendor", "12"});
        vendorMeta.put("Gifts & Seasonal", new String[]{"VND-106", "Solstice Seasonal & Gifting Corp", "London, UK", "Elena Rostova", "Seasonal Contract", "10"});
        vendorMeta.put("General Merchandise", new String[]{"VND-107", "Summit General Merchandise Supply", "Rotterdam, NL", "Arjun Mehta", "Global Aggregator", "14"});

        Map<String, List<Map<String, Object>>> byCategory = products.stream()
                .collect(Collectors.groupingBy(p -> String.valueOf(p.getOrDefault("category", "General Merchandise"))));

        List<Map<String, Object>> scorecards = new ArrayList<>();
        for (Map.Entry<String, String[]> entry : vendorMeta.entrySet()) {
            String category = entry.getKey();
            String[] meta = entry.getValue();
            List<Map<String, Object>> catProducts = byCategory.getOrDefault(category, Collections.emptyList());

            long skuCount = catProducts.size();
            long unitsSold = 0;
            long unitsCancelled = 0;
            double totalRevenue = 0;
            long orderCount = 0;
            long cancelCount = 0;

            for (Map<String, Object> p : catProducts) {
                unitsSold += ((Number) p.getOrDefault("unitsSold", 0L)).longValue();
                unitsCancelled += ((Number) p.getOrDefault("unitsCancelled", 0L)).longValue();
                totalRevenue += ((Number) p.getOrDefault("totalRevenue", 0.0)).doubleValue();
                orderCount += ((Number) p.getOrDefault("orderCount", 0L)).longValue();
                cancelCount += ((Number) p.getOrDefault("cancelCount", 0L)).longValue();
            }

            double defectRatePct = (orderCount + cancelCount) > 0
                    ? Math.round((cancelCount * 10000.0) / (orderCount + cancelCount)) / 100.0
                    : 0.0;

            double slaCompliancePct = Math.max(72.0, Math.min(99.5, Math.round((100.0 - defectRatePct * 1.4) * 10.0) / 10.0));
            String healthGrade = defectRatePct < 2.2 ? "A+ Optimal" : defectRatePct < 3.5 ? "A Healthy" : defectRatePct < 5.0 ? "B Monitor" : "C SLA Watch";

            List<Map<String, Object>> topRiskSkus = catProducts.stream()
                    .filter(p -> ((Number) p.getOrDefault("orderCount", 0L)).longValue() >= 20)
                    .sorted((a, b) -> Double.compare(
                            ((Number) b.getOrDefault("cancellationRate", 0.0)).doubleValue(),
                            ((Number) a.getOrDefault("cancellationRate", 0.0)).doubleValue()
                    ))
                    .limit(5)
                    .collect(Collectors.toList());

            List<Map<String, Object>> topSellingSkus = catProducts.stream()
                    .sorted((a, b) -> Double.compare(
                            ((Number) b.getOrDefault("totalRevenue", 0.0)).doubleValue(),
                            ((Number) a.getOrDefault("totalRevenue", 0.0)).doubleValue()
                    ))
                    .limit(5)
                    .collect(Collectors.toList());

            long poCountForVendor = vendorActionsLog.stream()
                    .filter(a -> meta[0].equals(a.get("vendorId")))
                    .count();

            Map<String, Object> card = new LinkedHashMap<>();
            card.put("vendorId", meta[0]);
            card.put("vendorName", meta[1]);
            card.put("hqLocation", meta[2]);
            card.put("vendorOwner", meta[3]);
            card.put("contractTier", meta[4]);
            card.put("leadTimeDays", Integer.parseInt(meta[5]));
            card.put("category", category);
            card.put("skuCount", skuCount);
            card.put("unitsSold", unitsSold);
            card.put("unitsReturned", unitsCancelled);
            card.put("totalRevenue", Math.round(totalRevenue * 100.0) / 100.0);
            card.put("defectRatePct", defectRatePct);
            card.put("slaCompliancePct", slaCompliancePct);
            card.put("healthGrade", healthGrade);
            card.put("activeActions", poCountForVendor);
            card.put("topRiskSkus", topRiskSkus);
            card.put("topSellingSkus", topSellingSkus);
            scorecards.add(card);
        }

        scorecards.sort((a, b) -> Double.compare(
                ((Number) b.get("totalRevenue")).doubleValue(),
                ((Number) a.get("totalRevenue")).doubleValue()
        ));
        return scorecards;
    }

    public List<Map<String, Object>> getVendorActions() {
        ensureSrmInitialized();
        return new ArrayList<>(vendorActionsLog);
    }

    public Map<String, Object> submitVendorAction(Map<String, Object> payload) {
        ensureSrmInitialized();
        String vendorId = String.valueOf(payload.getOrDefault("vendorId", "VND-101"));
        String vendorName = String.valueOf(payload.getOrDefault("vendorName", "Enterprise Supplier"));
        String actionType = String.valueOf(payload.getOrDefault("actionType", "PURCHASE_ORDER"));
        String stockCode = String.valueOf(payload.getOrDefault("stockCode", "MULTI-SKU"));
        int quantity = Math.max(1, parseInt(String.valueOf(payload.getOrDefault("quantity", 500)), 500));
        double estValue = parseDouble(String.valueOf(payload.getOrDefault("estimatedValue", 12500.0)), 12500.0);
        String notes = String.valueOf(payload.getOrDefault("notes", "Standard procurement replenishment cycle"));

        String ts = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String prefix = "CAPA_NOTICE".equalsIgnoreCase(actionType) ? "CAPA" : "PO";
        String rowKey = prefix + "_" + vendorId + "_" + ts;
        String nowHuman = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        String status = "CAPA_NOTICE".equalsIgnoreCase(actionType) ? "SLA_ESCALATED" : "PO_APPROVED";

        boolean committed = false;
        Connection conn = repository.getHBaseConnection();
        if (conn != null && !conn.isClosed() && repository.ensureTableExists(VENDOR_PO_TABLE, "po")) {
            try (Table t = conn.getTable(TableName.valueOf(VENDOR_PO_TABLE))) {
                Put p = new Put(Bytes.toBytes(rowKey));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("vendorId"), Bytes.toBytes(vendorId));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("vendorName"), Bytes.toBytes(vendorName));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("actionType"), Bytes.toBytes(actionType));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("stockCode"), Bytes.toBytes(stockCode));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("quantity"), Bytes.toBytes(String.valueOf(quantity)));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("estimatedValue"), Bytes.toBytes(String.valueOf(estValue)));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("notes"), Bytes.toBytes(notes));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("status"), Bytes.toBytes(status));
                p.addColumn(Bytes.toBytes("po"), Bytes.toBytes("createdAt"), Bytes.toBytes(nowHuman));
                t.put(p);
                committed = true;
            } catch (Exception e) {
                log.warn("Failed saving PO to HBase: {}", e.getMessage());
            }
        }

        Map<String, Object> record = new LinkedHashMap<>();
        record.put("rowKey", rowKey);
        record.put("vendorId", vendorId);
        record.put("vendorName", vendorName);
        record.put("actionType", actionType);
        record.put("stockCode", stockCode);
        record.put("quantity", quantity);
        record.put("estimatedValue", estValue);
        record.put("notes", notes);
        record.put("status", status);
        record.put("createdAt", nowHuman);
        record.put("hbaseCommitted", committed);
        vendorActionsLog.add(0, record);
        return record;
    }

    /**
     * Build live Service & RMA Desk queue from real cancellations joined with customer ML risk and persistent HBase ticket state.
     */
    public Map<String, Object> getServiceTickets(int page, int size, String statusFilter, String priorityFilter, String search) {
        ensureSrmInitialized();
        List<Map<String, Object>> cancellations = repository.getCancellations();
        Map<String, Map<String, Object>> custById = repository.getAllCustomers().stream()
                .collect(Collectors.toMap(
                        c -> String.valueOf(c.get("cid")),
                        c -> c,
                        (a, b) -> a
                ));

        List<Map<String, Object>> tickets = new ArrayList<>(cancellations.size());
        for (Map<String, Object> canc : cancellations) {
            String cid = String.valueOf(canc.get("cid"));
            String inv = String.valueOf(canc.get("invoice"));
            String ticketId = "RMA-" + inv + "-" + cid;
            double amount = Math.abs(((Number) canc.getOrDefault("amount", 0.0)).doubleValue());
            String ts14 = String.valueOf(canc.getOrDefault("ts14", ""));
            String formattedDate = String.valueOf(canc.getOrDefault("formattedDate", ts14));

            Map<String, Object> cust = custById.get(cid);
            double churnProb = cust != null ? ((Number) cust.getOrDefault("churnProb", 0.5)).doubleValue() : 0.5;
            String segment = cust != null ? String.valueOf(cust.getOrDefault("segment", "Regular")) : "Regular";
            String country = cust != null ? String.valueOf(cust.getOrDefault("country", "United Kingdom")) : "United Kingdom";
            String defaultOwner = cust != null ? String.valueOf(cust.getOrDefault("owner", "Priya Nair")) : "Priya Nair";

            String priority;
            int slaHours;
            if ((amount >= 500 || churnProb >= 0.75 || "Premium".equalsIgnoreCase(segment))) {
                priority = "P1 CRITICAL";
                slaHours = 4;
            } else if (amount >= 150 || churnProb >= 0.45) {
                priority = "P2 HIGH";
                slaHours = 12;
            } else {
                priority = "P3 NORMAL";
                slaHours = 24;
            }

            Map<String, Object> ov = ticketOverrides.get(ticketId);
            String status = ov != null ? String.valueOf(ov.get("status")) : (priority.equals("P1 CRITICAL") ? "ESCALATED" : "OPEN");
            String owner = ov != null && !ov.get("owner").equals("—") ? String.valueOf(ov.get("owner")) : defaultOwner;
            String resolution = ov != null ? String.valueOf(ov.get("resolution")) : "Pending triage";
            boolean hbaseCommitted = ov != null && Boolean.TRUE.equals(ov.get("hbaseCommitted"));

            if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
                if (!statusFilter.equalsIgnoreCase(status)) continue;
            }
            if (priorityFilter != null && !priorityFilter.isBlank() && !"ALL".equalsIgnoreCase(priorityFilter)) {
                if (!priority.toUpperCase().contains(priorityFilter.toUpperCase())) continue;
            }
            if (search != null && !search.isBlank()) {
                String s = search.toLowerCase().trim();
                if (!ticketId.toLowerCase().contains(s) && !cid.toLowerCase().contains(s)
                        && !inv.toLowerCase().contains(s) && !country.toLowerCase().contains(s)
                        && !owner.toLowerCase().contains(s)) {
                    continue;
                }
            }

            Map<String, Object> t = new LinkedHashMap<>();
            t.put("ticketId", ticketId);
            t.put("invoice", inv);
            t.put("cid", cid);
            t.put("country", country);
            t.put("segment", segment);
            t.put("churnProb", churnProb);
            t.put("refundValue", Math.round(amount * 100.0) / 100.0);
            t.put("priority", priority);
            t.put("slaHours", slaHours);
            t.put("status", status);
            t.put("owner", owner);
            t.put("resolution", resolution);
            t.put("ts14", ts14);
            t.put("formattedDate", formattedDate);
            t.put("hbaseCommitted", hbaseCommitted);
            tickets.add(t);
        }

        // Priority sort: P1 -> P2 -> P3, then highest refund value
        tickets.sort((a, b) -> {
            int pCmp = String.valueOf(a.get("priority")).compareTo(String.valueOf(b.get("priority")));
            if (pCmp != 0) return pCmp;
            return Double.compare(
                    ((Number) b.get("refundValue")).doubleValue(),
                    ((Number) a.get("refundValue")).doubleValue()
            );
        });

        int total = tickets.size();
        int safeSize = Math.max(1, Math.min(size, 100));
        int fromIndex = Math.min(page * safeSize, total);
        int toIndex = Math.min(fromIndex + safeSize, total);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("content", tickets.subList(fromIndex, toIndex));
        resp.put("page", page);
        resp.put("size", safeSize);
        resp.put("totalElements", total);
        resp.put("totalPages", (int) Math.ceil((double) total / safeSize));
        return resp;
    }

    public Map<String, Object> updateServiceTicket(Map<String, Object> payload) {
        ensureSrmInitialized();
        String ticketId = String.valueOf(payload.getOrDefault("ticketId", ""));
        String cid = String.valueOf(payload.getOrDefault("cid", ""));
        String status = String.valueOf(payload.getOrDefault("status", "IN_PROGRESS"));
        String owner = String.valueOf(payload.getOrDefault("owner", "Priya Nair"));
        String resolution = String.valueOf(payload.getOrDefault("resolution", "Assigned to Retention Desk"));
        boolean issueCredit = Boolean.parseBoolean(String.valueOf(payload.getOrDefault("issueCredit", false)));

        String nowHuman = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        boolean committed = false;
        Connection conn = repository.getHBaseConnection();

        if (!ticketId.isBlank() && conn != null && !conn.isClosed() && repository.ensureTableExists(TICKET_TABLE, "ticket")) {
            try (Table t = conn.getTable(TableName.valueOf(TICKET_TABLE))) {
                Put p = new Put(Bytes.toBytes(ticketId));
                p.addColumn(Bytes.toBytes("ticket"), Bytes.toBytes("status"), Bytes.toBytes(status));
                p.addColumn(Bytes.toBytes("ticket"), Bytes.toBytes("owner"), Bytes.toBytes(owner));
                p.addColumn(Bytes.toBytes("ticket"), Bytes.toBytes("resolution"), Bytes.toBytes(resolution));
                p.addColumn(Bytes.toBytes("ticket"), Bytes.toBytes("updatedAt"), Bytes.toBytes(nowHuman));
                t.put(p);
                committed = true;
            } catch (Exception e) {
                log.warn("Failed updating service ticket {} in HBase: {}", ticketId, e.getMessage());
            }
        }

        if (issueCredit && !cid.isBlank()) {
            repository.recordInteraction(
                    cid,
                    "M002",
                    "CONCIERGE",
                    "RMA Recovery Credit (" + ticketId + "): " + resolution
            );
        }

        Map<String, Object> ov = new LinkedHashMap<>();
        ov.put("ticketId", ticketId);
        ov.put("status", status);
        ov.put("owner", owner);
        ov.put("resolution", resolution);
        ov.put("updatedAt", nowHuman);
        ov.put("hbaseCommitted", committed);
        ticketOverrides.put(ticketId, ov);
        return ov;
    }

    public Map<String, Object> getSrmSummary() {
        ensureSrmInitialized();
        List<Map<String, Object>> vendors = getVendorScorecards();
        double avgDefect = vendors.stream().mapToDouble(v -> ((Number) v.get("defectRatePct")).doubleValue()).average().orElse(0.0);
        double avgSla = vendors.stream().mapToDouble(v -> ((Number) v.get("slaCompliancePct")).doubleValue()).average().orElse(96.0);
        double totalRev = vendors.stream().mapToDouble(v -> ((Number) v.get("totalRevenue")).doubleValue()).sum();

        long resolvedCount = ticketOverrides.values().stream()
                .filter(v -> "RESOLVED".equalsIgnoreCase(String.valueOf(v.get("status"))))
                .count();
        long escalatedCount = ticketOverrides.values().stream()
                .filter(v -> "ESCALATED".equalsIgnoreCase(String.valueOf(v.get("status"))))
                .count();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("vendorCount", vendors.size());
        summary.put("totalSkusManaged", repository.getAllProducts().size());
        summary.put("totalVendorRevenue", Math.round(totalRev));
        summary.put("avgDefectRatePct", Math.round(avgDefect * 100.0) / 100.0);
        summary.put("avgSlaCompliancePct", Math.round(avgSla * 10.0) / 10.0);
        summary.put("totalVendorPOsAndCapas", vendorActionsLog.size());
        summary.put("totalRmaEvents", repository.getCancellations().size());
        summary.put("ticketsResolved", resolvedCount);
        summary.put("ticketsExplicitlyEscalated", escalatedCount);
        return summary;
    }

    private String val(Result r, String cf, String col) {
        byte[] b = r.getValue(Bytes.toBytes(cf), Bytes.toBytes(col));
        return b != null ? Bytes.toString(b) : "—";
    }

    private int parseInt(String s, int def) {
        try { return Integer.parseInt(s); } catch (Exception e) { return def; }
    }

    private double parseDouble(String s, double def) {
        try { return Double.parseDouble(s); } catch (Exception e) { return def; }
    }
}
