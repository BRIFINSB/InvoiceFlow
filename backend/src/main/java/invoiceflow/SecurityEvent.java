package invoiceflow;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "security_events", indexes = {
    @Index(name = "idx_security_timestamp", columnList = "timestamp")
})
public class SecurityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(length = 100)
    public String username;

    @Column(nullable = false, length = 50)
    public String eventType;

    @Column(length = 64)
    public String ipAddress;

    @Column(nullable = false)
    public Instant timestamp = Instant.now();

    public SecurityEvent() {}
}