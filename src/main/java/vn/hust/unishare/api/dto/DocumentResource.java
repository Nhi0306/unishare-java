package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.ReviewStatus;

import java.time.Instant;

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
                .build();
    }
}
