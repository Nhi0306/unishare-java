package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.hust.unishare.api.dto.DocumentRequestResource;
import vn.hust.unishare.api.dto.PageResponse;
import vn.hust.unishare.api.dto.RequestPayload;
import vn.hust.unishare.domain.DocumentRequest;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DocumentRequestService;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ApiDocumentRequestController {

    private final DocumentRequestService requestService;

    @GetMapping("/requests")
    public PageResponse<DocumentRequestResource> index(
            @RequestParam(value = "page", defaultValue = "1") int page) {
        return PageResponse.of(requestService.approved(page), DocumentRequestResource::from);
    }

    @GetMapping("/my/requests")
    public PageResponse<DocumentRequestResource> mine(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestParam(value = "page", defaultValue = "1") int page) {
        return PageResponse.of(
                requestService.mine(principal.getId(), page),
                DocumentRequestResource::from);
    }

    @PostMapping("/requests")
    public ResponseEntity<Map<String, Object>> store(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestBody RequestPayload payload) {

        DocumentRequest saved = requestService.create(
                principal.getId(), payload.getTitle(),
                payload.getDescription(), payload.getCategoryId());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Yêu cầu tìm tài liệu đã được gửi và đang chờ Admin duyệt.");
        body.put("data", DocumentRequestResource.from(saved));

        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }
}
