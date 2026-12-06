package crm.api.controller;

import crm.api.service.CampaignService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/campaigns")
public class CampaignController {

    private final CampaignService campaignService;

    @Autowired
    public CampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping
    public ResponseEntity<?> getCampaigns() {
        return ResponseEntity.ok(campaignService.getCampaigns());
    }

    @GetMapping("/offers")
    public ResponseEntity<?> getOffers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String campaign,
            @RequestParam(required = false) String search) {

        return ResponseEntity.ok(campaignService.getOffers(page, size, campaign, search));
    }

    @PostMapping("/simulate-voucher")
    public ResponseEntity<?> simulateVoucher(@RequestBody(required = false) Map<String, Object> config) {
        return ResponseEntity.ok(campaignService.simulateVoucherImplementation(
                config != null ? config : Map.of()
        ));
    }

    @PostMapping("/dispatch-batch")
    public ResponseEntity<?> dispatchBatch(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(campaignService.dispatchVoucherBatch(payload));
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateAndSyncOffers() {
        return ResponseEntity.ok(campaignService.generateAndSyncOffers());
    }

    @PostMapping("/dispatch")
    public ResponseEntity<?> dispatchCampaign(@RequestBody Map<String, String> payload) {
        String cid = payload.get("cid");
        String campaignId = payload.getOrDefault("campaignId", "M002");
        String channel = payload.getOrDefault("channel", "EMAIL");
        String notes = payload.getOrDefault("notes", "Dispatched from CRM Dashboard");

        if (cid == null || cid.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Customer ID (cid) is required"));
        }

        Map<String, Object> result = campaignService.dispatchCampaign(cid, campaignId, channel, notes);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/interactions")
    public ResponseEntity<?> getInteractions(
            @RequestParam(required = false) String cid,
            @RequestParam(defaultValue = "100") int limit) {
        java.util.List<java.util.Map<String, Object>> list = campaignService.getInteractions(cid);
        if ((cid == null || cid.isBlank() || "all".equalsIgnoreCase(cid)) && limit > 0 && list.size() > limit) {
            return ResponseEntity.ok(list.subList(0, Math.min(limit, 500)));
        }
        return ResponseEntity.ok(list);
    }
}
