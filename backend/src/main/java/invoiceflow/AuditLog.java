package invoiceflow;

import jakarta.persistence.*;
import java.time.Instant;
import java.math.BigDecimal;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String invoiceId;

    @Column(nullable = false)
    public String companyName;

    @Column(nullable = false)
    public String action;

    @Column(precision = 19, scale = 2)
    public BigDecimal amount;

    public String approvalStatus;

    public String paymentStatus;

    @Column(nullable = false)
    public Instant timestamp = Instant.now();

    public AuditLog() {}
}