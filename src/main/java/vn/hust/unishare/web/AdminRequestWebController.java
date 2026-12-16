package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.domain.ReviewStatus;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ApprovalOutcome;
import vn.hust.unishare.service.ApprovalService;
import vn.hust.unishare.service.DocumentRequestService;

@Controller
@RequiredArgsConstructor
public class AdminRequestWebController {

    private final DocumentRequestService requestService;
    private final ApprovalService approvalService;

    @GetMapping("/admin/requests")
    public String index(@RequestParam(value = "page", defaultValue = "1") int page,
                        @RequestParam(value = "status", required = false) String status,
                        Model model) {

        ReviewStatus filter = AdminDocumentWebController.parseStatus(status);

        model.addAttribute("requests", requestService.adminList(filter, page));
        model.addAttribute("statusFilter", filter == null ? "" : filter.label());
        model.addAttribute("pageUrl",
                WebUtils.pageUrl("/admin/requests", "status", filter == null ? null : filter.label()));

        return "admin/requests/index";
    }

    @PostMapping("/admin/requests/{id}/approve")
    public String approve(@PathVariable Long id,
                          @AuthenticationPrincipal AppUserPrincipal principal,
                          RedirectAttributes redirectAttributes) {

        ApprovalOutcome outcome = approvalService.decideRequest(
                id, ReviewStatus.APPROVED, principal.getUser(), null);

        AdminDocumentWebController.flashOutcome(redirectAttributes, outcome);
        return "redirect:/admin/requests";
    }

    @PostMapping("/admin/requests/{id}/reject")
    public String reject(@PathVariable Long id,
                         @RequestParam(value = "admin_note", required = false) String adminNote,
                         @AuthenticationPrincipal AppUserPrincipal principal,
                         RedirectAttributes redirectAttributes) {

        if (adminNote == null || adminNote.isBlank()) {
            redirectAttributes.addFlashAttribute("error",
                    "Vui lòng nhập lý do từ chối yêu cầu.");
            return "redirect:/admin/requests";
        }

        if (adminNote.length() > 1000) {
            redirectAttributes.addFlashAttribute("error",
                    "Lý do từ chối không được vượt quá 1000 ký tự.");
            return "redirect:/admin/requests";
        }

        ApprovalOutcome outcome = approvalService.decideRequest(
                id, ReviewStatus.REJECTED, principal.getUser(), adminNote.trim());

        AdminDocumentWebController.flashOutcome(redirectAttributes, outcome);
        return "redirect:/admin/requests";
    }
}
