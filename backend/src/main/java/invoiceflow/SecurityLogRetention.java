package invoiceflow;

import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.jdbc.core.JdbcTemplate;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.sql.Timestamp;

@Component
@EnableScheduling
public class SecurityLogRetention {

    private final JdbcTemplate jdbc;

    public SecurityLogRetention(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Scheduled(cron = "0 0 2 * * *")
    public void cleanup() {

        Instant cutoff = Instant.now()
            .minus(90, ChronoUnit.DAYS);

        jdbc.update(
            "DELETE FROM security_events WHERE timestamp < ?",
            Timestamp.from(cutoff)
        );
    }
}