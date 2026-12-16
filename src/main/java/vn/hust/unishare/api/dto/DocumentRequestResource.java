package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.DocumentRequest;

import java.time.Instant;

@Getter
@Builder
public class DocumentRequestResource {

    private final Long id;
    private final String title;
    private final String description;
    private final String status;

    @JsonProperty("admin_note")
    private final String adminNote;

    private final CategoryResource category;
    private final UserResource.Summary user;

    @JsonProperty("created_at")
    private final Instant createdAt;

    @JsonProperty("reviewed_by")
    private final UserResource.Summary reviewedBy;

    @JsonProperty("reviewed_at")
    private final Instant reviewedAt;

    public static DocumentRequestResource from(DocumentRequest request) {
        if (request == null) {
            return null;
        }

        return DocumentRequestResource.builder()
                .id(request.getId())
                .title(request.getTitle())
                .description(request.getDescription())
                .status(request.getStatus().label())
                .adminNote(request.getAdminNote())
                .category(CategoryResource.from(request.getCategory()))
                .user(UserResource.Summary.from(request.getUser()))
                .createdAt(request.getCreatedAt())
                .reviewedBy(UserResource.Summary.from(request.getReviewedBy()))
                .reviewedAt(request.getReviewedAt())
                .build();
    }
}
