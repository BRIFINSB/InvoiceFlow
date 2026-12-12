package invoiceflow;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/risks")
public class RiskController {

    private final InvoiceRepository repository;

    public RiskController(InvoiceRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Map<String, Object>> getRisks() {

        List<Invoice> invoices = repository.findAll();

        List<Map<String, Object>> results = new ArrayList<>();

        for (Invoice invoice : invoices) {
            results.add(RiskEngine.analyze(invoice, invoices));
        }

        results.sort((a, b) -> Integer.compare(
            (Integer) b.get("riskScore"),
            (Integer) a.get("riskScore")
        ));

        return results;
    }
}