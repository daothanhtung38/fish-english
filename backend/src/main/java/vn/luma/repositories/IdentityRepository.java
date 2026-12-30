package vn.luma.repositories;

import vn.luma.models.entities.Identity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface IdentityRepository extends JpaRepository<Identity, UUID> {
    Optional<Identity> findByProviderAndSubject(String provider, String subject);
}
