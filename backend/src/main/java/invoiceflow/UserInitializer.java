package invoiceflow;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;

@Component
public class UserInitializer implements CommandLineRunner {

    private final UserRepository repository;
    private final PasswordEncoder encoder;

    public UserInitializer(
        UserRepository repository,
        PasswordEncoder encoder
    ) {
        this.repository = repository;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {

        if (!repository.existsByUsernameIgnoreCase("admin") || "true".equalsIgnoreCase(System.getenv("INVOICEFLOW_RESET_ADMIN"))) {

            String password =
                System.getenv("INVOICEFLOW_ADMIN_PASSWORD");

            if (password == null || password.length() < 12 ||
                password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
                throw new IllegalStateException(
                    "Admin password must have at least 12 characters and at most 72 UTF-8 bytes"
                );
            }

            AppUser admin = repository.findByUsernameIgnoreCase("admin").orElseGet(AppUser::new);

            admin.username = "admin";
            admin.password = encoder.encode(password);
            admin.fullName = "System Administrator";
            admin.role = "ADMIN";
            admin.active = true;

            admin.tokenVersion++;
            repository.save(admin);

            System.out.println("Admin account created successfully!");
        }
    }
}
