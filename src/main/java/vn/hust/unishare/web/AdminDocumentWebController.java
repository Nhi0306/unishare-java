package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.domain.SummaryStatus;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ApprovalOutcome;
import vn.hust.unishare.service.ApprovalService;
import vn.hust.unishare.service.DocumentService;
import vn.hust.unishare.service.DocumentSummaryService;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Controller
@RequiredArgsConstructor
public class AdminDocumentWebController {

    private final DocumentService documentService;
    private final ApprovalService approvalService;
    private final DocumentSummaryService documentSummaryService;

    @GetMapping("/admin/documents")
    public String index(@RequestParam(value = "page", defaultValue = "1") int page,
                        @RequestParam(value = "status", required = false) String status,
                        Model model) {

        ReviewStatus filter = parseStatus(status);
        org.springframework.data.domain.Page<Document> documents =
                documentService.adminList(filter, page);

        // Tai lieu cu chua co tom tat se tu dong duoc xep hang khi admin mo trang.
        documentSummaryService.queueMissing(documents.getContent());

        List<Document> content = documents.getContent();
        boolean hasProcessingSummaries = content.stream().anyMatch(document -> {
            SummaryStatus summaryStatus = document.getEffectiveSummaryStatus();
            return summaryStatus == SummaryStatus.NONE
                    || summaryStatus == SummaryStatus.QUEUED
                    || summaryStatus == SummaryStatus.PROCESSING;
        });

        model.addAttribute("documents", documents);
        model.addAttribute("hasProcessingSummaries", hasProcessingSummaries);
        model.addAttribute("statusFilter", filter == null ? "" : filter.label());
        model.addAttribute("pageUrl",
                WebUtils.pageUrl("/admin/documents", "status", filter == null ? null : filter.label()));

        return "admin/documents/index";
    }

    @PostMapping("/admin/documents/{id}/summarize")
    public String summarize(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        boolean queued = documentSummaryService.requestSummary(id, true);

        if (queued) {
            redirectAttributes.addFlashAttribute("success",
                    "Đã xếp hàng tạo tóm tắt AI. Trang sẽ tự cập nhật khi xong.");
        } else {
            redirectAttributes.addFlashAttribute("warning",
                    "Không thể bắt đầu tóm tắt lúc này (tài liệu đang xử lý hoặc chưa cấu hình OPENROUTER_API_KEY).");
        }

        return "redirect:/admin/documents";
    }

    @PostMapping("/admin/documents/summarize-missing")
    public String summarizeMissing(RedirectAttributes redirectAttributes) {
        int queued = documentSummaryService.queueAllMissing();

        if (queued > 0) {
            redirectAttributes.addFlashAttribute("success",
                    "Đã xếp hàng tóm tắt " + queued + " tài liệu cũ còn thiếu.");
        } else {
            redirectAttributes.addFlashAttribute("warning",
                    "Không có tài liệu nào cần tóm tắt hoặc chưa cấu hình OPENROUTER_API_KEY trong .env.");
        }

        return "redirect:/admin/documents";
    }

    @PostMapping("/admin/documents/{id}/approve")
    public String approve(@PathVariable Long id,
                          @AuthenticationPrincipal AppUserPrincipal principal,
                          RedirectAttributes redirectAttributes) {

        ApprovalOutcome outcome = approvalService.decideDocument(
                id, ReviewStatus.APPROVED, principal.getUser());

        flashOutcome(redirectAttributes, outcome);
        return "redirect:/admin/documents";
    }

    @PostMapping("/admin/documents/{id}/reject")
    public String reject(@PathVariable Long id,
                         @AuthenticationPrincipal AppUserPrincipal principal,
                         RedirectAttributes redirectAttributes) {

        ApprovalOutcome outcome = approvalService.decideDocument(
                id, ReviewStatus.REJECTED, principal.getUser());

        flashOutcome(redirectAttributes, outcome);
        return "redirect:/admin/documents";
    }

    @GetMapping("/admin/documents/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        DocumentService.DownloadPayload payload = documentService.download(id, false);

        return ResponseEntity.ok()
                .contentType(payload.getMediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(payload.getFilename(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .body(payload.getResource());
    }

    static void flashOutcome(RedirectAttributes redirectAttributes, ApprovalOutcome outcome) {
        if (outcome.isNotFound()) {
            redirectAttributes.addFlashAttribute("error", outcome.getMessage());
        } else if (outcome.isSuccess()) {
            redirectAttributes.addFlashAttribute("success", outcome.getMessage());
        } else {
            redirectAttributes.addFlashAttribute("warning", outcome.getMessage());
        }
    }

    static ReviewStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }

        try {
            return ReviewStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
