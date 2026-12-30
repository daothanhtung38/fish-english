package vn.luma.models.entities;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
public class Learner {
    @Id private UUID id;
    @Column(nullable = false, length = 80) private String displayName;
    @Column(nullable = false, length = 20) private String role;
    @Column(nullable = false) private Instant createdAt;
    protected Learner() {}
    public Learner(String name, String role) {
        id = UUID.randomUUID(); displayName = name; this.role = role; createdAt = Instant.now();
    }
    public UUID getId() { return id; }
    public String getDisplayName() { return displayName; }
    public String getRole() { return role; }
    public void setDisplayName(String value) { displayName = value; }
}
