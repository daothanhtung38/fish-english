package vn.luma.repositories;

import vn.luma.models.entities.Preference;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface PreferenceRepository extends JpaRepository<Preference, UUID> {}
