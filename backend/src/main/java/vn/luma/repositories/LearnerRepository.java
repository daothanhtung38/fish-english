package vn.luma.repositories;

import vn.luma.models.entities.Learner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
public interface LearnerRepository extends JpaRepository<Learner, UUID> {}
