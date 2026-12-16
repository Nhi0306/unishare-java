package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DashboardService;

@Controller
@RequiredArgsConstructor
public class StudentDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/student/dashboard")
    public String index(@AuthenticationPrincipal AppUserPrincipal principal, Model model) {
        Long userId = principal.getId();

        model.addAttribute("stats", dashboardService.studentStats(userId));
        model.addAttribute("recentDocuments", dashboardService.recentDocumentsFor(userId));
        model.addAttribute("recentRequests", dashboardService.recentRequestsFor(userId));

        return "student/dashboard";
    }
}
