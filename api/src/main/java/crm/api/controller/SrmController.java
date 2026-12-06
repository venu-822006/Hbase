package crm.api.controller;

import crm.api.service.SrmService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/srm")
@CrossOrigin(origins = "*")
public class SrmController {

    private final SrmService srmService;

    @Autowired
    public SrmController(SrmService srmService) {
        this.srmService = srmService;
    }

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary() {
        return ResponseEntity.ok(srmService.getSrmSummary());
    }

    @GetMapping("/vendors")
    public ResponseEntity<?> getVendors() {
        return ResponseEntity.ok(srmService.getVendorScorecards());
    }

    @GetMapping("/vendors/actions")
    public ResponseEntity<?> getVendorActions() {
        return ResponseEntity.ok(srmService.getVendorActions());
    }

    @PostMapping("/vendors/action")
    public ResponseEntity<?> submitVendorAction(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(srmService.submitVendorAction(payload));
    }

    @GetMapping("/tickets")
    public ResponseEntity<?> getTickets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(srmService.getServiceTickets(page, size, status, priority, search));
    }

    @PostMapping("/tickets/update")
    public ResponseEntity<?> updateTicket(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(srmService.updateServiceTicket(payload));
    }
}
