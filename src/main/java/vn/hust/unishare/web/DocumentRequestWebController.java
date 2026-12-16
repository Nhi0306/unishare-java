package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.repo.CategoryRepository;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.DocumentRequestService;
import vn.hust.unishare.service.ValidationException;
import vn.hust.unishare.web.form.RequestForm;

import javax.validation.Valid;

@Controller
@RequiredArgsConstructor
public class DocumentRequestWebController {

    private final DocumentRequestService requestService;
    private final CategoryRepository categoryRepository;

    @GetMapping("/student/requests")
    public String index(@RequestParam(value = "page", defaultValue = "1") int page,
                        Model model) {
        model.addAttribute("requests", requestService.approved(page));
        model.addAttribute("pageUrl", WebUtils.pageUrl("/student/requests"));
        return "student/requests/index";
    }

    @GetMapping("/student/my-requests")
    public String mine(@AuthenticationPrincipal AppUserPrincipal principal,
                       @RequestParam(value = "page", defaultValue = "1") int page,
                       Model model) {
        model.addAttribute("requests", requestService.mine(principal.getId(), page));
        model.addAttribute("pageUrl", WebUtils.pageUrl("/student/my-requests"));
        return "student/requests/mine";
    }

    @GetMapping("/student/requests/create")
    public String create(Model model) {
        if (!model.containsAttribute("form")) {
            model.addAttribute("form", new RequestForm());
        }
        model.addAttribute("categories", categoryRepository.findAllByOrderByNameAsc());
        return "student/requests/create";
    }

    @PostMapping("/student/requests")
    public String store(@Valid @ModelAttribute("form") RequestForm form,
                        BindingResult binding,
                        @AuthenticationPrincipal AppUserPrincipal principal,
                        Model model,
                        RedirectAttributes redirectAttributes) {

        if (!binding.hasErrors()) {
            try {
                requestService.create(principal.getId(), form.getTitle(),
                        form.getDescription(), form.getCategoryId());

                redirectAttributes.addFlashAttribute("success",
                        "Yêu cầu tìm tài liệu đã được gửi và đang chờ Admin duyệt.");
                return "redirect:/student/my-requests";
            } catch (ValidationException ex) {
                ex.getErrors().forEach((field, message) ->
                        binding.rejectValue(field, "invalid", message));
            }
        }

        model.addAttribute("categories", categoryRepository.findAllByOrderByNameAsc());
        return "student/requests/create";
    }
}
