package vn.hust.unishare.repo;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import vn.hust.unishare.domain.DocumentRequest;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.domain.User;

import javax.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface DocumentRequestRepository extends JpaRepository<DocumentRequest, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from DocumentRequest r where r.id = :id")
    Optional<DocumentRequest> findByIdForUpdate(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update DocumentRequest r set r.status = :newStatus, r.adminNote = :adminNote, "
            + "r.reviewedBy = :admin, r.reviewedAt = :reviewedAt, r.updatedAt = :reviewedAt, "
            + "r.version = r.version + 1 where r.id = :id and r.status = :pending")
    int decideIfPending(@Param("id") Long id,
                        @Param("newStatus") ReviewStatus newStatus,
                        @Param("adminNote") String adminNote,
                        @Param("admin") User admin,
                        @Param("reviewedAt") Instant reviewedAt,
                        @Param("pending") ReviewStatus pending);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    @Query("select r from DocumentRequest r where r.id = :id")
    Optional<DocumentRequest> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<DocumentRequest> findByStatus(ReviewStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<DocumentRequest> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<DocumentRequest> findByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    List<DocumentRequest> findTop6ByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    List<DocumentRequest> findTop6ByStatusOrderByCreatedAtDesc(ReviewStatus status);

    long countByStatus(ReviewStatus status);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, ReviewStatus status);
}
