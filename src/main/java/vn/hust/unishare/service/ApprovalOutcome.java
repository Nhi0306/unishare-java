package vn.hust.unishare.service;

import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.ReviewStatus;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Ket qua cua mot lan duyet. Chi mot request nhan duoc success = true,
 * cac request den sau nhan conflict kem thong tin nguoi da xu ly.
 */
@Getter
@Builder
public class ApprovalOutcome {

    private final boolean success;
    private final ReviewStatus status;
    private final String message;
    private final String reviewedByName;
    private final Instant reviewedAt;
    private final boolean notFound;

    private static final DateTimeFormatter VI_TIME =
            DateTimeFormatter.ofPattern("HH:mm:ss dd/MM/yyyy")
                    .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    public static ApprovalOutcome success(ReviewStatus status, String message, String adminName, Instant at) {
        return ApprovalOutcome.builder()
                .success(true)
                .status(status)
                .message(message)
                .reviewedByName(adminName)
                .reviewedAt(at)
                .build();
    }

    public static ApprovalOutcome conflict(String entityLabel, ReviewStatus status,
                                           String reviewerName, Instant reviewedAt) {
        String who = reviewerName == null ? "một quản trị viên khác" : reviewerName;
        String when = reviewedAt == null ? "" : " lúc " + VI_TIME.format(reviewedAt);
        String statusText = "";
        if (status != null) {
            switch (status) {
                case APPROVED:
                    statusText = "đã được duyệt";
                    break;
                case REJECTED:
                    statusText = "đã bị từ chối";
                    break;
                case PENDING:
                    statusText = "đang chờ duyệt";
                    break;
                default:
                    statusText = "";
            }
        }

        return ApprovalOutcome.builder()
                .success(false)
                .status(status)
                .message(entityLabel + " " + statusText + " bởi " + who + when
                        + ". Bạn không phải người xử lý bản ghi này.")
                .reviewedByName(reviewerName)
                .reviewedAt(reviewedAt)
                .build();
    }

    public static ApprovalOutcome notFound(String message) {
        return ApprovalOutcome.builder()
                .success(false)
                .notFound(true)
                .message(message)
                .build();
    }
}
