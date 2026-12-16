package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.domain.Document;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DocumentService;
import vn.hust.unishare.service.ValidationException;
import vn.hust.unishare.web.form.DocumentUploadForm;

import javax.validation.Valid;

@Controller
@RequiredArgsConstructor
public class DocumentWebController {

    private final DocumentService documentService;
    private final CategoryRepository categoryRepository;

    @GetMapping("/student/documents")
    public String index(@AuthenticationPrincipal AppUserPrincipal principal,
                        @RequestParam(value = "page", defaultValue = "1") int page,
                        Model model) {
        model.addAttribute("documents", documentService.mine(principal.getId(), page));
        return "student/documents/index";
    }

    @GetMapping("/student/documents/create")
    public String create(Model model) {
        if (!model.containsAttribute("form")) {
            model.addAttribute("form", new DocumentUploadForm());
        }
        model.addAttribute("categories", categoryRepository.findAllByOrderByNameAsc());
        return "student/documents/create";
    }

    @PostMapping("/student/documents")
    public String store(@Valid @ModelAttribute("form") DocumentUploadForm form,
                        BindingResult binding,
                        @AuthenticationPrincipal AppUserPrincipal principal,
                        Model model,
                        RedirectAttributes redirectAttributes) {

        if (!binding.hasErrors()) {
            try {
                Document saved = documentService.upload(
                        principal.getId(), form.getTitle(), form.getDescription(),
                        form.getCategoryId(), form.getDocument());

                redirectAttributes.addFlashAttribute("success",
                        "Tải tài liệu \"" + saved.getTitle()
                                + "\" lên thành công! Tài liệu đang chờ Admin duyệt.");

                return "redirect:/student/documents";
            } catch (ValidationException ex) {
                ex.getErrors().forEach((field, message) ->
                        binding.rejectValue(field, "invalid", message));
            }
        }

        model.addAttribute("categories", categoryRepository.findAllByOrderByNameAsc());
        return "student/documents/create";
    }
}
