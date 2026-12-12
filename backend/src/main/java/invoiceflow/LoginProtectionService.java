package invoiceflow;

import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.Map;
import java.util.Locale;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class LoginProtectionService {

    private static final int MAX_ATTEMPTS = 5;
    private static final long LOCK_SECONDS = 900;

    private static final Logger logger =
        LoggerFactory.getLogger(LoginProtectionService.class);

    private final Map<String, Attempt> attempts = new HashMap<>();

    private static class Attempt {
        int failures;
        Instant expiresAt;
    }

    private String normalize(String username) {
        return username.trim().toLowerCase(Locale.ROOT);
    }

    private void cleanup() {
        Instant now = Instant.now();
        attempts.entrySet().removeIf(
            entry -> !entry.getValue().expiresAt.isAfter(now)
        );
    }

    public synchronized boolean isBlocked(String username) {
        cleanup();

        Attempt attempt = attempts.get(normalize(username));

        return attempt != null &&
               attempt.failures >= MAX_ATTEMPTS;
    }

    public synchronized void loginFailed(String username) {
        cleanup();

        String key = normalize(username);

        if (!attempts.containsKey(key) && attempts.size() >= 10000) {
            return;
        }

        Attempt attempt = attempts.computeIfAbsent(
            key, k -> new Attempt()
        );

        if (attempt.failures >= MAX_ATTEMPTS) {
            return;
        }

        attempt.failures++;
        attempt.expiresAt = Instant.now().plusSeconds(LOCK_SECONDS);

        logger.warn("Failed login attempt recorded");

        if (attempt.failures >= MAX_ATTEMPTS) {
            logger.warn("Temporary login lockout activated");
        }
    }

    public synchronized void loginSucceeded(String username) {
        attempts.remove(normalize(username));
    }
}
