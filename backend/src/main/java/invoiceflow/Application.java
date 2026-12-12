package invoiceflow;

import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.util.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@SpringBootApplication
@RestController
@RequestMapping("/api/invoices")
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

    private final InvoiceRepository repository;
    private final AuditRepository auditRepository;

    public Application(InvoiceRepository repository,
                       AuditRepository auditRepository) {
        this.repository = repository;
        this.auditRepository = auditRepository;
    }

    private void recordAudit(Invoice i, String action) {
        AuditLog log = new AuditLog();
        log.invoiceId = i.invoiceId;
        log.companyName = i.companyName;
        log.amount = i.amount;
        log.action = action;
        log.approvalStatus = i.status;
        log.paymentStatus = i.paymentStatus;
        auditRepository.save(log);
    }

    private ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private Invoice find(String id, String company) {
        return repository
            .findByInvoiceIdIgnoreCaseAndCompanyNameIgnoreCase(id, company)
            .orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Invoice not found"));
    }

    @GetMapping
    public synchronized List<Invoice> all() {
        return repository.findAll();
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public synchronized Invoice create(@RequestBody Invoice i) {

        if (i.invoiceId == null || i.companyName == null
            || i.invoiceId.isBlank() || i.companyName.isBlank()
            || i.amount == null || i.amount.signum() <= 0) {
            throw error(HttpStatus.BAD_REQUEST, "Invalid invoice details");
        }

        i.invoiceId = i.invoiceId.trim();
        i.companyName = i.companyName.trim();

        if (repository.findByInvoiceIdIgnoreCaseAndCompanyNameIgnoreCase(
            i.invoiceId, i.companyName).isPresent()) {
            throw error(HttpStatus.CONFLICT, "Duplicate invoice detected");
        }

        i.id = null;
        i.status = "PENDING";
        i.paymentStatus = "UNPAID";
        i.createdDate = LocalDate.now();

        Invoice saved = repository.save(i);
        recordAudit(saved, "CREATED");
        return saved;
    }

    @GetMapping("/search")
    public synchronized Invoice search(
        @RequestParam String id,
        @RequestParam String company) {
        return find(id, company);
    }

    @org.springframework.transaction.annotation.Transactional
    @PutMapping("/{action}")
    public synchronized Invoice update(
        @PathVariable String action,
        @RequestParam String id,
        @RequestParam String company) {

        Invoice i = find(id, company);

        if (action.equals("pay")
            && i.status.equals("APPROVED")
            && i.paymentStatus.equals("UNPAID")) {

            i.paymentStatus = "PAID";

        } else if (i.status.equals("PENDING")
            && (action.equals("approve") || action.equals("reject"))) {

            i.status = action.equals("approve") ? "APPROVED" : "REJECTED";

        } else {
            throw error(HttpStatus.CONFLICT, "Invalid status transition");
        }

        Invoice saved = repository.save(i);
        recordAudit(saved, action.toUpperCase(Locale.ROOT));
        return saved;
    }

    @org.springframework.transaction.annotation.Transactional
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public synchronized void delete(
        @RequestParam String id,
        @RequestParam String company) {

        Invoice i = find(id, company);

        if (!i.status.equals("PENDING")) {
            throw error(HttpStatus.CONFLICT,
                "Only pending invoices can be deleted");
        }

        repository.delete(i);
        recordAudit(i, "DELETED");
    }

    @GetMapping("/dashboard")
    public synchronized Map<String, Object> dashboard() {

        List<Invoice> records = repository.findAll();

        return Map.of(
            "totalInvoices", records.size(),
            "totalAmount", records.stream()
                .map(i -> i.amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
        );
    }
}

@Entity
@Table(name = "invoices")
class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonIgnore
    public Long id;

    @Column(nullable = false)
    public String invoiceId;

    @Column(nullable = false)
    public String companyName;

    public String status = "PENDING";

    public String paymentStatus = "UNPAID";

    @Column(nullable = false, precision = 19, scale = 2)
    public BigDecimal amount;

    public LocalDate createdDate = LocalDate.now();

    public Invoice() {}
}

interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceIdIgnoreCaseAndCompanyNameIgnoreCase(
        String invoiceId, String companyName
    );
}
