package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import vn.hust.unishare.service.DashboardService;

@Controller
@RequiredArgsConstructor
public class AdminDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/admin/dashboard")
    public String index(Model model) {
        model.addAttribute("stats", dashboardService.adminStats());
        return "admin/dashboard";
    }
}
