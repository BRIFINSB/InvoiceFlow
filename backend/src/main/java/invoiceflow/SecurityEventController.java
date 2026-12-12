package invoiceflow;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.List;

@RestController
@RequestMapping("/api/security")
public class SecurityEventController {

    private final SecurityEventRepository repository;

    public SecurityEventController(
            SecurityEventRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/events")
    public List<SecurityEvent> getEvents(
            Authentication authentication) {

        if (authentication == null ||
            authentication.getAuthorities().stream()
                .noneMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Admin access required"
            );
        }

        return repository.findTop100ByOrderByTimestampDesc();
    }
}