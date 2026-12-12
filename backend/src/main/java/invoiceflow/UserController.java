package invoiceflow;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository repository;
    private final PasswordEncoder encoder;

    private final Set<String> allowedRoles =
        Set.of("ADMIN", "FINANCE", "APPROVER");

    public UserController(
        UserRepository repository,
        PasswordEncoder encoder
    ) {
        this.repository = repository;
        this.encoder = encoder;
    }

    // VIEW ALL EMPLOYEES

    @GetMapping
    public List<AppUser> getUsers() {
        return repository.findAll();
    }

    // CREATE EMPLOYEE

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppUser createUser(
        @RequestBody Map<String, String> data
    ) {

        String username = data
            .getOrDefault("username", "")
            .trim()
            .toLowerCase(Locale.ROOT);

        String fullName = data
            .getOrDefault("fullName", "")
            .trim();

        String password = data
            .getOrDefault("password", "");

        String role = data
            .getOrDefault("role", "")
            .trim()
            .toUpperCase(Locale.ROOT);

        if (!username.matches("[a-z0-9._-]{3,50}")) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid username"
            );
        }

        if (fullName.isBlank() || fullName.length() > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid full name"
            );
        }

        validatePassword(password);

        if (!allowedRoles.contains(role)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid employee role"
            );
        }

        if (repository.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Username already exists"
            );
        }

        AppUser user = new AppUser();

        user.username = username;
        user.fullName = fullName;
        user.password = encoder.encode(password);
        user.role = role;
        user.active = true;

        try {
            return repository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Unable to create duplicate user"
            );
        }
    }

    // ACTIVATE OR DEACTIVATE EMPLOYEE

    @PutMapping("/{id}/status")
    public AppUser updateStatus(
        @PathVariable Long id,
        @RequestBody Map<String, Boolean> data,
        Authentication authentication
    ) {

        AppUser user = findUser(id);

        Boolean active = data.get("active");

        if (active == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Active status is required"
            );
        }

        if (!active &&
            (user.username.equalsIgnoreCase(
                authentication.getName()
            ) || user.username.equalsIgnoreCase("admin"))) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot deactivate this administrator"
            );
        }

        user.active = active;

        return repository.save(user);
    }

    // RESET EMPLOYEE PASSWORD

    @PutMapping("/{id}/password")
    public Map<String, String> resetPassword(
        @PathVariable Long id,
        @RequestBody Map<String, String> data
    ) {

        AppUser user = findUser(id);

        String password =
            data.getOrDefault("password", "");

        validatePassword(password);

        user.password = encoder.encode(password);

        repository.save(user);

        return Map.of(
            "message",
            "Password updated successfully"
        );
    }

    // FIND EMPLOYEE

    private AppUser findUser(Long id) {

        return repository.findById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Employee not found"
                )
            );
    }

    // PASSWORD VALIDATION

    private void validatePassword(String password) {

        if (password == null ||
            password.length() < 12 ||
            password.getBytes(
                StandardCharsets.UTF_8
            ).length > 72) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must have at least 12 characters and at most 72 UTF-8 bytes"
            );
        }
    }
}