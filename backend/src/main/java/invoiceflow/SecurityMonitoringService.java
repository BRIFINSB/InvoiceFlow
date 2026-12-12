package invoiceflow;

import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class SecurityMonitoringService {

    private static final Logger logger =
        LoggerFactory.getLogger(SecurityMonitoringService.class);

    private final SecurityEventRepository repository;

    public SecurityMonitoringService(
            SecurityEventRepository repository) {
        this.repository = repository;
    }

    public void record(String username,
                       String eventType,
                       String ipAddress) {

        try {
            SecurityEvent event = new SecurityEvent();

            event.username = limit(username, 100);
            event.eventType = limit(eventType, 50);
            event.ipAddress = limit(ipAddress, 64);

            repository.save(event);

        } catch (RuntimeException ex) {
            logger.error("Unable to save security event");
        }
    }

    private String limit(String value, int max) {
        if (value == null) {
            return null;
        }

        return value.length() > max
            ? value.substring(0, max)
            : value;
    }
}