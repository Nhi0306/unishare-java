package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.hust.unishare.api.dto.DocumentRequestResource;
import vn.hust.unishare.api.dto.DocumentResource;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DashboardService;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ApiDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/dashboard")
    public Map<String, Object> index(@AuthenticationPrincipal AppUserPrincipal principal) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("stats", dashboardService.studentStats(principal.getId()));
        body.put("recent_documents", dashboardService.latestApprovedDocuments()
                .stream().map(DocumentResource::from).collect(Collectors.toList()));
        body.put("recent_requests", dashboardService.latestApprovedRequests()
                .stream().map(DocumentRequestResource::from).collect(Collectors.toList()));
        return body;
    }
}
