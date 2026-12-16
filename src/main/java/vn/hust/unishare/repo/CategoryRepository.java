package vn.hust.unishare.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.hust.unishare.domain.Category;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findAllByOrderByNameAsc();

    Optional<Category> findBySlug(String slug);

    boolean existsByName(String name);
}
