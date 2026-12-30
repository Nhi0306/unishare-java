package vn.hust.unishare.repo;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.domain.SummaryStatus;
import vn.hust.unishare.domain.User;

import javax.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    /**
     * Khoa bi quan (SELECT ... FOR UPDATE) tren dong tai lieu.
     * Request duyet thu 2 se phai cho request thu 1 commit xong.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Document d where d.id = :id")
    Optional<Document> findByIdForUpdate(@Param("id") Long id);

    /**
     * Buoc chot nguyen tu: chi cap nhat khi ban ghi van con PENDING.
     * Tra ve 1 cho dung mot request thang cuoc, 0 cho tat ca request den sau.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Document d set d.status = :newStatus, d.reviewedBy = :admin, "
            + "d.reviewedAt = :reviewedAt, d.updatedAt = :reviewedAt, d.version = d.version + 1 "
            + "where d.id = :id and d.status = :pending")
    int decideIfPending(@Param("id") Long id,
                        @Param("newStatus") ReviewStatus newStatus,
                        @Param("admin") User admin,
                        @Param("reviewedAt") Instant reviewedAt,
                        @Param("pending") ReviewStatus pending);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    @Query("select d from Document d where d.id = :id")
    Optional<Document> findDetailedById(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Document d set d.downloadCount = d.downloadCount + 1 where d.id = :id")
    int incrementDownloadCount(@Param("id") Long id);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    @Override
    Page<Document> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByStatus(ReviewStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByStatusAndTitleContainingIgnoreCase(ReviewStatus status, String title, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByStatusAndCategoryId(ReviewStatus status, Long categoryId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByStatusAndCategoryIdAndTitleContainingIgnoreCase(
            ReviewStatus status, Long categoryId, String title, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    Page<Document> findByUserIdAndStatus(Long userId, ReviewStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    List<Document> findTop6ByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"user", "category", "reviewedBy"})
    List<Document> findTop6ByStatusOrderByCreatedAtDesc(ReviewStatus status);

    long countByStatus(ReviewStatus status);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, ReviewStatus status);

    /** Danh sach tai lieu can tao tom tat (chua co hoac tung loi). */
    @Query("select d from Document d where d.summaryStatus is null or d.summaryStatus in :statuses")
    List<Document> findBySummaryStatusNullOrIn(@Param("statuses") Collection<SummaryStatus> statuses);
}
