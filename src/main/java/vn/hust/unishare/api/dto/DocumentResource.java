package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.ReviewStatus;

import java.time.Instant;
import java.util.List;

@Getter
@Builder
public class DocumentResource {

    private final Long id;
    private final String title;
    private final String description;
    private final CategoryResource category;
    private final UserResource.Summary uploader;

    @JsonProperty("file_name")
    private final String fileName;

    @JsonProperty("file_type")
    private final String fileType;

    @JsonProperty("file_size")
    private final Long fileSize;

    @JsonProperty("download_count")
    private final Long downloadCount;

    private final String status;

    @JsonProperty("created_at")
    private final Instant createdAt;

    @JsonProperty("download_url")
    private final String downloadUrl;

    @JsonProperty("admin_download_url")
    private final String adminDownloadUrl;

    @JsonProperty("reviewed_by")
    private final UserResource.Summary reviewedBy;

    @JsonProperty("reviewed_at")
    private final Instant reviewedAt;

    // ===== Tóm tắt AI =====
    private final String summary;

    @JsonProperty("summary_points")
    private final List<String> summaryPoints;

    @JsonProperty("summary_status")
    private final String summaryStatus;

    @JsonProperty("summary_status_label")
    private final String summaryStatusLabel;

    @JsonProperty("summary_error")
    private final String summaryError;

    @JsonProperty("source_language")
    private final String sourceLanguage;

    @JsonProperty("source_language_name")
    private final String sourceLanguageName;

    @JsonProperty("summary_generated_at")
    private final Instant summaryGeneratedAt;

    @JsonProperty("summary_model")
    private final String summaryModel;

    public static DocumentResource from(Document document) {
        return from(document, false);
    }

    public static DocumentResource from(Document document, boolean adminView) {
        if (document == null) {
            return null;
        }

        boolean approved = document.getStatus() == ReviewStatus.APPROVED;

        return DocumentResource.builder()
                .id(document.getId())
                .title(document.getTitle())
                .description(document.getDescription())
                .category(CategoryResource.from(document.getCategory()))
                .uploader(UserResource.Summary.from(document.getUser()))
                .fileName(document.getOriginalName())
                .fileType(document.getFileType())
                .fileSize(document.getFileSize())
                .downloadCount(document.getDownloadCount())
                .status(document.getStatus().label())
                .createdAt(document.getCreatedAt())
                .downloadUrl(approved ? "/api/documents/" + document.getId() + "/download" : null)
                .adminDownloadUrl(adminView
                        ? "/api/admin/documents/" + document.getId() + "/download"
                        : null)
                .reviewedBy(UserResource.Summary.from(document.getReviewedBy()))
                .reviewedAt(document.getReviewedAt())
                .summary(document.getSummary())
                .summaryPoints(document.getSummaryPointList())
                .summaryStatus(document.getEffectiveSummaryStatus().getCode())
                .summaryStatusLabel(document.getEffectiveSummaryStatus().getLabel())
                .summaryError(adminView ? document.getSummaryError() : null)
                .sourceLanguage(document.getSourceLanguage())
                .sourceLanguageName(document.getSourceLanguageName())
                .summaryGeneratedAt(document.getSummaryGeneratedAt())
                .summaryModel(adminView ? document.getSummaryModel() : null)
                .build();
    }
}
