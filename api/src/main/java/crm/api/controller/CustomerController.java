package crm.api.controller;

import crm.api.service.CustomerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    @Autowired
    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<?> getCustomers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String segment,
            @RequestParam(required = false) String country,
            @RequestParam(required = false) String risk,
            @RequestParam(required = false) String owner,
            @RequestParam(defaultValue = "risk") String sortBy) {

        return ResponseEntity.ok(customerService.getCustomers(page, size, search, segment, country, risk, owner, sortBy));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getCustomerById(@PathVariable String id) {
        return customerService.getCustomerById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/owner")
    public ResponseEntity<?> updateOwnerAndStage(
            @PathVariable String id,
            @RequestBody Map<String, String> payload
    ) {
        String owner = payload.get("owner");
        String stage = payload.get("lifecycleStage");
        return customerService.updateOwnerAndStage(id, owner, stage)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
