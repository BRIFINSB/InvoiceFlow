package invoiceflow;

import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.http.HttpMethod;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;

@Configuration
public class SecurityConfig {

    @Bean
    public SecretKey jwtKey() {
        String secret = System.getenv("INVOICEFLOW_JWT_SECRET");

        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT secret missing");
        }

        byte[] key = Base64.getDecoder().decode(secret);

        if (key.length < 32) {
            throw new IllegalStateException("JWT secret too short");
        }

        return new SecretKeySpec(key, "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey key) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key));
    }

    @Bean
    public JwtDecoder jwtDecoder(SecretKey key, UserRepository repository) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder
            .withSecretKey(key)
            .macAlgorithm(MacAlgorithm.HS256)
            .build();

        var defaultValidator =
            JwtValidators.createDefaultWithIssuer("invoiceflow");

        decoder.setJwtValidator(jwt -> {

            var result = defaultValidator.validate(jwt);

            if (result.hasErrors()) {
                return result;
            }

            boolean allowed = repository
                .findByUsernameIgnoreCase(jwt.getSubject())
                .filter(user -> user.active)
                .filter(user -> user.role.equals(
                    jwt.getClaimAsString("role")
                ))
                .filter(user -> {
                    Number version = jwt.getClaim("tokenVersion");
                    return version != null &&
                        user.tokenVersion == version.longValue();
                })
                .isPresent();

            if (!allowed) {
                return org.springframework.security.oauth2.core
                    .OAuth2TokenValidatorResult.failure(
                        new org.springframework.security.oauth2.core
                            .OAuth2Error(
                                "invalid_token",
                                "Account inactive or permissions changed",
                                null
                            )
                    );
            }

            return org.springframework.security.oauth2.core
                .OAuth2TokenValidatorResult.success();
        });

        return decoder;
    }

    @Bean
    public JwtAuthenticationConverter jwtConverter() {
        JwtGrantedAuthoritiesConverter roles =
            new JwtGrantedAuthoritiesConverter();

        roles.setAuthoritiesClaimName("role");
        roles.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter =
            new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(roles);

        return converter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
        HttpSecurity http,
        JwtAuthenticationConverter converter, SecurityMonitoringService monitoring
    ) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .addFilterBefore(
                new LoginRateLimitFilter(monitoring),
                org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ERROR).permitAll()

                .requestMatchers(HttpMethod.POST,
                    "/api/auth/login").permitAll()

                .requestMatchers(HttpMethod.PUT,
                    "/api/auth/password").authenticated()

                .requestMatchers("/api/users/**",
                    "/api/audit/**").hasRole("ADMIN")

                .requestMatchers(HttpMethod.POST,
                    "/api/invoices",
                    "/api/ocr/**").hasAnyRole("ADMIN", "FINANCE")

                .requestMatchers(HttpMethod.PUT,
                    "/api/invoices/approve",
                    "/api/invoices/reject")
                    .hasAnyRole("ADMIN", "APPROVER")

                .requestMatchers(HttpMethod.PUT,
                    "/api/invoices/pay")
                    .hasAnyRole("ADMIN", "FINANCE")

                .requestMatchers(HttpMethod.DELETE,
                    "/api/invoices")
                    .hasRole("ADMIN")

                .requestMatchers(HttpMethod.GET,
                    "/api/invoices",
                    "/api/invoices/**",
                    "/api/risks")
                    .hasAnyRole("ADMIN", "FINANCE", "APPROVER")

                .requestMatchers("/api/security/**").hasRole("ADMIN")
                .anyRequest().denyAll()
            )
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(converter)));

        return http.build();
    }
}

