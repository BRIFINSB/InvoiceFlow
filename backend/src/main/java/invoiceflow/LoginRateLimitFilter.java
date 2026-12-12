package invoiceflow;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public class LoginRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_REQUESTS = 20;
    private static final long WINDOW_MS = 60000;

    private final SecurityMonitoringService monitoring;
    private final Map<String, Window> clients = new HashMap<>();

    public LoginRateLimitFilter(SecurityMonitoringService monitoring) {
        this.monitoring = monitoring;
    }

    private static class Window {
        long start;
        int count;
        boolean reported;
    }

    private enum Decision {
        ALLOWED, BLOCKED, BLOCKED_AND_REPORT
    }

    private synchronized Decision check(String ip) {

        long now = System.currentTimeMillis();

        clients.entrySet().removeIf(
            entry -> now - entry.getValue().start >= WINDOW_MS
        );

        if (!clients.containsKey(ip) && clients.size() >= 10000) {
            return Decision.BLOCKED;
        }

        Window window = clients.computeIfAbsent(ip, key -> {
            Window value = new Window();
            value.start = now;
            return value;
        });

        if (window.count >= MAX_REQUESTS) {
            if (!window.reported) {
                window.reported = true;
                return Decision.BLOCKED_AND_REPORT;
            }

            return Decision.BLOCKED;
        }

        window.count++;
        return Decision.ALLOWED;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {

        if ("POST".equals(request.getMethod()) &&
            "/api/auth/login".equals(request.getServletPath())) {

            String ip = request.getRemoteAddr();
            Decision decision = check(ip);

            if (decision != Decision.ALLOWED) {

                if (decision == Decision.BLOCKED_AND_REPORT) {
                    monitoring.record(
                        null,
                        "RATE_LIMIT_EXCEEDED",
                        ip
                    );
                }

                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                response.setContentType("application/json");
                response.getWriter().write(
                    "{\"message\":\"Too many login requests. Try again later.\"}"
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}