package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.hust.unishare.api.dto.DocumentResource;
import vn.hust.unishare.api.dto.PageResponse;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DocumentService;
import vn.hust.unishare.service.ValidationException;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ApiDocumentController {

    private final DocumentService documentService;
    private final CategoryRepository categoryRepository;

    @GetMapping("/documents")
    public PageResponse<DocumentResource> index(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "category_id", required = false) Long categoryId,
            @RequestParam(value = "page", defaultValue = "1") int page) {

        if (search != null && search.length() > 100) {
            throw new ValidationException(
                    "search", "The search may not be greater than 100 characters.");
        }

        if (categoryId != null && !categoryRepository.existsById(categoryId)) {
            throw new ValidationException(
                    "category_id", "The selected category id is invalid.");
        }

        return PageResponse.of(
                documentService.library(search, categoryId, page),
                DocumentResource::from);
    }

    @GetMapping("/documents/{id}")
    public Map<String, Object> show(@PathVariable Long id) {
        Document document = documentService.getApproved(id);
        return Map.of("data", DocumentResource.from(document));
    }

    @GetMapping("/documents/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        return fileResponse(documentService.download(id, true));
    }

    @GetMapping("/my/documents")
    public PageResponse<DocumentResource> mine(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestParam(value = "page", defaultValue = "1") int page) {

        return PageResponse.of(
                documentService.mine(principal.getId(), page),
                DocumentResource::from);
    }

    @PostMapping("/documents")
    public ResponseEntity<Map<String, Object>> store(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "category_id", required = false) Long categoryId,
            @RequestParam(value = "document", required = false) MultipartFile document) {

        Document saved = documentService.upload(
                principal.getId(), title, description, categoryId, document);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Tải tài liệu lên thành công. Tài liệu đang chờ Admin duyệt.");
        body.put("data", DocumentResource.from(saved));

        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    static ResponseEntity<Resource> fileResponse(DocumentService.DownloadPayload payload) {
        return ResponseEntity.ok()
                .contentType(payload.getMediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(payload.getFilename(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .body(payload.getResource());
    }
}
