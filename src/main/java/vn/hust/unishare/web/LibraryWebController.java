package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.service.DocumentService;

import java.nio.charset.StandardCharsets;

@Controller
@RequiredArgsConstructor
public class LibraryWebController {

    private final DocumentService documentService;
    private final CategoryRepository categoryRepository;

    @GetMapping("/student/library")
    public String index(@RequestParam(value = "search", required = false) String search,
                        @RequestParam(value = "category_id", required = false) Long categoryId,
                        @RequestParam(value = "page", defaultValue = "1") int page,
                        Model model) {

        model.addAttribute("documents", documentService.library(search, categoryId, page));
        model.addAttribute("categories", categoryRepository.findAllByOrderByNameAsc());
        model.addAttribute("search", search);
        model.addAttribute("selectedCategoryId", categoryId);
        model.addAttribute("pageUrl",
                WebUtils.pageUrl("/student/library", "search", search, "category_id", categoryId));

        return "student/library/index";
    }

    @GetMapping("/student/library/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        DocumentService.DownloadPayload payload = documentService.download(id, true);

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
