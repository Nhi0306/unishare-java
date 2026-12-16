package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.hust.unishare.api.dto.*;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.*;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * API quan tri cho app di dong.
 *
 * <p>Cac endpoint approve/reject tra ve:</p>
 * <ul>
 *   <li>200 + success=true cho admin thang cuoc.</li>
 *   <li>409 + success=false cho admin bam sau (kem nguoi da duyet).</li>
 *   <li>404 neu ban ghi khong ton tai.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class ApiAdminController {

    private final DashboardService dashboardService;
    private final DocumentService documentService;
    private final DocumentRequestService requestService;
    private final ApprovalService approvalService;

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        Map<String, Long> admin = dashboardService.adminStats();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total_students", admin.get("totalStudents"));
        stats.put("total_documents", admin.get("totalDocuments"));
        stats.put("pending_documents", admin.get("pendingDocuments"));
        stats.put("total_requests", admin.get("totalRequests"));
        stats.put("pending_requests", admin.get("pendingRequests"));

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("stats", stats);
        body.put("pending_documents", documentService
                .adminList(ReviewStatus.PENDING, 1).getContent()
                .stream().map(document -> DocumentResource.from(document, true))
                .collect(Collectors.toList()));
        body.put("pending_requests", requestService
                .adminList(ReviewStatus.PENDING, 1).getContent()
                .stream().map(DocumentRequestResource::from)
                .collect(Collectors.toList()));

        return body;
    }

    @GetMapping("/documents")
    public PageResponse<DocumentResource> documents(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "page", defaultValue = "1") int page) {

        return PageResponse.of(
                documentService.adminList(parseStatus(status), page),
                document -> DocumentResource.from(document, true));
    }

    @GetMapping("/documents/{id}")
    public Map<String, Object> document(@PathVariable Long id) {
        return Map.of("data", DocumentResource.from(documentService.getDetailed(id), true));
    }

    @GetMapping("/documents/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        return ApiDocumentController.fileResponse(documentService.download(id, false));
    }

    @PostMapping("/documents/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveDocument(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal) {

        ApprovalOutcome outcome = approvalService.decideDocument(
                id, ReviewStatus.APPROVED, principal.getUser());

        return outcomeResponse(outcome, () -> DocumentResource.from(
                documentService.getDetailed(id), true));
    }

    @PostMapping("/documents/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectDocument(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal) {

        ApprovalOutcome outcome = approvalService.decideDocument(
                id, ReviewStatus.REJECTED, principal.getUser());

        return outcomeResponse(outcome, () -> DocumentResource.from(
                documentService.getDetailed(id), true));
    }

    @GetMapping("/requests")
    public PageResponse<DocumentRequestResource> requests(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "page", defaultValue = "1") int page) {

        return PageResponse.of(
                requestService.adminList(parseStatus(status), page),
                DocumentRequestResource::from);
    }

    @PostMapping("/requests/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal AppUserPrincipal principal) {

        ApprovalOutcome outcome = approvalService.decideRequest(
                id, ReviewStatus.APPROVED, principal.getUser(), null);

        return outcomeResponse(outcome, () -> DocumentRequestResource.from(
                requestService.getDetailed(id)));
    }

    @PostMapping("/requests/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectRequest(
            @PathVariable Long id,
            @RequestBody(required = false) RejectPayload payload,
            @AuthenticationPrincipal AppUserPrincipal principal) {

        String note = payload == null ? null : payload.getAdminNote();

        if (note == null || note.isBlank()) {
            throw new ValidationException("admin_note", "Vui lòng nhập lý do từ chối.");
        }

        if (note.length() > 1000) {
            throw new ValidationException(
                    "admin_note", "Lý do từ chối tối đa 1000 ký tự.");
        }

        ApprovalOutcome outcome = approvalService.decideRequest(
                id, ReviewStatus.REJECTED, principal.getUser(), note.trim());

        return outcomeResponse(outcome, () -> DocumentRequestResource.from(
                requestService.getDetailed(id)));
    }

    private ResponseEntity<Map<String, Object>> outcomeResponse(
            ApprovalOutcome outcome, java.util.function.Supplier<Object> dataSupplier) {

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", outcome.isSuccess());
        body.put("changed", outcome.isSuccess());
        body.put("message", outcome.getMessage());
        body.put("status", outcome.getStatus() == null ? null : outcome.getStatus().label());
        body.put("reviewed_by", outcome.getReviewedByName());
        body.put("reviewed_at", outcome.getReviewedAt());

        if (!outcome.isNotFound()) {
            body.put("data", dataSupplier.get());
        }

        HttpStatus code = outcome.isNotFound()
                ? HttpStatus.NOT_FOUND
                : outcome.isSuccess() ? HttpStatus.OK : HttpStatus.CONFLICT;

        return ResponseEntity.status(code).body(body);
    }

    private ReviewStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }

        try {
            return ReviewStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new ValidationException("status", "The selected status is invalid.");
        }
    }
}
