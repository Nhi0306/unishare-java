package vn.hust.unishare.domain;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import javax.persistence.*;
import java.time.Instant;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Entity
@Table(name = "documents", indexes = {
        @Index(name = "idx_documents_status_created", columnList = "status, created_at"),
        @Index(name = "idx_documents_user", columnList = "user_id"),
        @Index(name = "idx_documents_category", columnList = "category_id")
})
@Getter
@Setter
@NoArgsConstructor
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(length = 2000)
    private String description;

    @Column(name = "file_path", nullable = false, length = 255)
    private String filePath;

    @Column(name = "original_name", nullable = false, length = 255)
    private String originalName;

    @Column(name = "file_type", nullable = false, length = 20)
    private String fileType;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(name = "download_count", nullable = false)
    private Long downloadCount = 0L;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReviewStatus status = ReviewStatus.PENDING;

    /** Khoa lac quan: chan ghi de khi 2 request cung sua mot ban ghi. */
    @Version
    @Column(nullable = false)
    private long version;

    /** Admin da xu ly ban ghi nay (null neu con pending). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** ===== Tom tat AI ===== */
    @Enumerated(EnumType.STRING)
    @Column(name = "summary_status", length = 20)
    private SummaryStatus summaryStatus = SummaryStatus.NONE;

    @Lob
    @Column(name = "summary")
    private String summary;

    @Lob
    @Column(name = "summary_points")
    private String summaryPoints;

    @Column(name = "summary_error", length = 500)
    private String summaryError;

    @Column(name = "source_language", length = 16)
    private String sourceLanguage;

    @Column(name = "source_language_name", length = 64)
    private String sourceLanguageName;

    @Column(name = "summary_generated_at")
    private Instant summaryGeneratedAt;

    @Column(name = "summary_model", length = 100)
    private String summaryModel;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (summaryStatus == null) {
            summaryStatus = SummaryStatus.NONE;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    @PostLoad
    void ensureSummaryDefaults() {
        if (summaryStatus == null) {
            summaryStatus = SummaryStatus.NONE;
        }
    }

    @Transient
    public SummaryStatus getEffectiveSummaryStatus() {
        return summaryStatus == null ? SummaryStatus.NONE : summaryStatus;
    }

    @Transient
    public List<String> getSummaryPointList() {
        if (summaryPoints == null || summaryPoints.isBlank()) {
            return Collections.emptyList();
        }

        return Arrays.stream(summaryPoints.split("\\r?\\n"))
                .map(String::trim)
                .filter(line -> !line.isEmpty())
                .collect(Collectors.toList());
    }
}
