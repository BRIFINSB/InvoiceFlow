package invoiceflow;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "app_users")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, unique = true)
    public String username;

    @JsonIgnore
    @Column(nullable = false)
    public String password;

    @Column(nullable = false)
    public String fullName;

    @Column(nullable = false)
    public String role;

    public boolean active = true;

    @Column(nullable = false, columnDefinition = "bigint default 0")
    public long tokenVersion = 0L;

    public AppUser() {
    }
}