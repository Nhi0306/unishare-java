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
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ApprovalOutcome;
import vn.hust.unishare.service.ApprovalService;
import vn.hust.unishare.service.DocumentService;

import java.nio.charset.StandardCharsets;

@Controller
@RequiredArgsConstructor
public class AdminDocumentWebController {

    private final DocumentService documentService;
    private final ApprovalService approvalService;

    @GetMapping("/admin/documents")
    public String index(@RequestParam(value = "page", defaultValue = "1") int page,
                        @RequestParam(value = "status", required = false) String status,
                        Model model) {

        ReviewStatus filter = parseStatus(status);

        model.addAttribute("documents", documentService.adminList(filter, page));
        model.addAttribute("statusFilter", filter == null ? "" : filter.label());
        model.addAttribute("pageUrl",
                WebUtils.pageUrl("/admin/documents", "status", filter == null ? null : filter.label()));

        return "admin/documents/index";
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
