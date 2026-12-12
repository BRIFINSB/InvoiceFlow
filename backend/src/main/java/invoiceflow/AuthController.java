package invoiceflow;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginProtectionService loginProtection;
    private final String dummyHash;
    private final SecurityMonitoringService monitoring;

    public AuthController(
        UserRepository repository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        LoginProtectionService loginProtection,
        SecurityMonitoringService monitoring
    ) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginProtection = loginProtection;
        this.monitoring = monitoring;
        this.dummyHash = passwordEncoder.encode(
            java.util.UUID.randomUUID().toString()
        );
    }

    public record LoginRequest(
        String username,
        String password
    ) {}

    @PostMapping("/login")
    public Map<String, Object> login(
        @RequestBody LoginRequest request,
        HttpServletRequest httpRequest
    ) {

        if (request.username() == null ||
            request.password() == null ||
            request.username().isBlank() ||
            request.password().isBlank() ||
            request.username().length() > 100 ||
            request.password().getBytes(
                StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid login input"
            );
        }

        String username = request.username().trim();

        if (loginProtection.isBlocked(username)) {
            monitoring.record(username, "LOGIN_BLOCKED",
                httpRequest.getRemoteAddr());
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many login attempts. Try again later."
            );
        }

        AppUser user = repository
            .findByUsernameIgnoreCase(username)
            .orElse(null);

        boolean passwordValid = passwordEncoder.matches(
            request.password(),
            user == null ? dummyHash : user.password
        );

        if (user == null || !user.active || !passwordValid) {

            loginProtection.loginFailed(username);

            monitoring.record(username, "LOGIN_FAILED",
                httpRequest.getRemoteAddr());

            if (loginProtection.isBlocked(username)) {
                monitoring.record(username, "ACCOUNT_LOCKED",
                    httpRequest.getRemoteAddr());
            }

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid credentials"
            );
        }

        if (loginProtection.isBlocked(username)) {
            monitoring.record(username, "LOGIN_BLOCKED",
                httpRequest.getRemoteAddr());
            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many login attempts. Try again later."
            );
        }

        loginProtection.loginSucceeded(username);

        monitoring.record(user.username, "LOGIN_SUCCESS",
            httpRequest.getRemoteAddr());

        return Map.of(
            "token", jwtService.generateToken(user),
            "username", user.username,
            "fullName", user.fullName,
            "role", user.role,
            "expiresIn", 3600
        );
    }

    public record PasswordChangeRequest(
        String currentPassword,
        String newPassword
    ) {}

    @PutMapping("/password")
    public Map<String, String> changePassword(
        @RequestBody PasswordChangeRequest request,
        Authentication authentication,
        HttpServletRequest httpRequest
    ) {

        if (request.currentPassword() == null ||
            request.newPassword() == null ||
            request.currentPassword().isBlank() ||
            request.newPassword().isBlank() ||
            request.newPassword().length() < 12 ||
            request.newPassword().getBytes(
                StandardCharsets.UTF_8).length > 72 ||
            request.currentPassword().getBytes(
                StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid password. New password requires at least 12 characters and at most 72 UTF-8 bytes."
            );
        }

        AppUser user = repository
            .findByUsernameIgnoreCase(authentication.getName())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "User account not found"
            ));

        if (!user.active ||
            !passwordEncoder.matches(
                request.currentPassword(), user.password)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Current password is incorrect"
            );
        }

        if (passwordEncoder.matches(
            request.newPassword(), user.password)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "New password must be different"
            );
        }

        user.password = passwordEncoder.encode(
            request.newPassword()
        );

        user.tokenVersion++;

        repository.save(user);

        monitoring.record(user.username, "PASSWORD_CHANGED",
            httpRequest.getRemoteAddr());

        return Map.of(
            "message",
            "Password changed successfully. Please sign in again."
        );
    }
}
