package vn.hust.unishare.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.hust.unishare.domain.Role;
import vn.hust.unishare.domain.User;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByApiToken(String apiToken);

    boolean existsByEmail(String email);

    long countByRole(Role role);
}
