package vn.luma.models.entities;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"provider", "subject"}))
public class Identity {
    @Id private UUID id;
    @OneToOne(optional = false, fetch = FetchType.EAGER) @JoinColumn(name = "learner_id", unique = true)
    private Learner learner;
    @Column(nullable = false, length = 30) private String provider;
    @Column(nullable = false, length = 254) private String subject;
    @Column(nullable = false) private String passwordHash;
    @Column(nullable=false) private boolean emailVerified;
    public boolean isEmailVerified() { return emailVerified; }
    protected Identity() {}
    public Identity(Learner learner, String email, String hash) {
        id = UUID.randomUUID(); this.learner = learner; provider = "email"; subject = email; passwordHash = hash;
    }
    public Learner getLearner() { return learner; }
    public String getSubject() { return subject; }
    public String getPasswordHash() { return passwordHash; }
}
