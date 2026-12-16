package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.DocumentRequest;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.repo.DocumentRepository;
import vn.hust.unishare.repo.DocumentRequestRepository;

import java.time.Instant;

/**
 * Xu ly duyet tap trung cho ca website va API di dong.
 *
 * <p>Bai toan: nhieu admin co the bam "Duyet" cung luc. Chi duy nhat MOT nguoi
 * duoc phep thay doi trang thai that su. Cach lam gom 3 lop bao ve:</p>
 *
 * <ol>
 *   <li>{@code SELECT ... FOR UPDATE} (khoa bi quan) de cac transaction cung
 *       mot dong phai xep hang truoc khi doc trang thai.</li>
 *   <li>Cau UPDATE co dieu kien {@code WHERE status = 'PENDING'}: o tang
 *       database, chi mot transaction co the doi trang thai. Day la lop bao
 *       ve quyet dinh, dung ca khi chay nhieu instance server.</li>
 *   <li>Truong {@code @Version} (khoa lac quan) chan viec ghi de ngau nhien
 *       tu cac luong cap nhat khac.</li>
 * </ol>
 *
 * <p>Ket qua: nguoi thang nhan SUCCESS, nhung nguoi den sau nhan CONFLICT kem
 * ten admin da xu ly va thoi diem xu ly.</p>
 */
@Service
@RequiredArgsConstructor
public class ApprovalService {

    private final DocumentRepository documentRepository;
    private final DocumentRequestRepository requestRepository;

    @Transactional
    public ApprovalOutcome decideDocument(Long documentId, ReviewStatus target, User admin) {
        return decideDocument(documentId, target, admin, null);
    }

    @Transactional
    public ApprovalOutcome decideDocument(Long documentId, ReviewStatus target, User admin, String note) {
        requireDecision(target);

        Document locked = documentRepository.findByIdForUpdate(documentId)
                .orElseGet(() -> documentRepository.findDetailedById(documentId).orElse(null));

        if (locked == null) {
            return ApprovalOutcome.notFound("Không tìm thấy tài liệu.");
        }

        // Lop 1: sau khi co khoa, doc lai trang thai.
        if (locked.getStatus() != ReviewStatus.PENDING) {
            return conflictDocument(locked);
        }

        Instant now = Instant.now();

        // Lop 2: UPDATE ... WHERE status = PENDING. Chi 1 request tra ve 1.
        int affected = documentRepository.decideIfPending(
                documentId, target, admin, now, ReviewStatus.PENDING);

        if (affected != 1) {
            Document latest = documentRepository.findDetailedById(documentId).orElse(locked);
            return conflictDocument(latest);
        }

        String message = target == ReviewStatus.APPROVED
                ? "Tài liệu đã được phê duyệt thành công."
                : "Tài liệu đã bị từ chối.";

        return ApprovalOutcome.success(target, message, admin.getName(), now);
    }

    @Transactional
    public ApprovalOutcome decideRequest(Long requestId, ReviewStatus target, User admin, String adminNote) {
        requireDecision(target);

        DocumentRequest locked = requestRepository.findByIdForUpdate(requestId)
                .orElseGet(() -> requestRepository.findDetailedById(requestId).orElse(null));

        if (locked == null) {
            return ApprovalOutcome.notFound("Không tìm thấy yêu cầu tìm tài liệu.");
        }

        if (locked.getStatus() != ReviewStatus.PENDING) {
            return conflictRequest(locked);
        }

        Instant now = Instant.now();
        String note = target == ReviewStatus.REJECTED ? adminNote : null;

        int affected = requestRepository.decideIfPending(
                requestId, target, note, admin, now, ReviewStatus.PENDING);

        if (affected != 1) {
            DocumentRequest latest = requestRepository.findDetailedById(requestId).orElse(locked);
            return conflictRequest(latest);
        }

        String message = target == ReviewStatus.APPROVED
                ? "Đã phê duyệt yêu cầu tìm tài liệu thành công."
                : "Đã từ chối yêu cầu tìm tài liệu.";

        return ApprovalOutcome.success(target, message, admin.getName(), now);
    }

    private void requireDecision(ReviewStatus target) {
        if (target == null || target == ReviewStatus.PENDING) {
            throw new ValidationException("status", "Trạng thái duyệt không hợp lệ.");
        }
    }

    private ApprovalOutcome conflictDocument(Document document) {
        String reviewer = document.getReviewedBy() == null
                ? null
                : document.getReviewedBy().getName();

        return ApprovalOutcome.conflict(
                "Tài liệu", document.getStatus(), reviewer, document.getReviewedAt());
    }

    private ApprovalOutcome conflictRequest(DocumentRequest request) {
        String reviewer = request.getReviewedBy() == null
                ? null
                : request.getReviewedBy().getName();

        return ApprovalOutcome.conflict(
                "Yêu cầu", request.getStatus(), reviewer, request.getReviewedAt());
    }
}
