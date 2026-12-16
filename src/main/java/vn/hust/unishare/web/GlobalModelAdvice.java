package vn.hust.unishare.web;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;
import vn.hust.unishare.security.AppUserPrincipal;

import java.time.Year;

@ControllerAdvice(basePackages = "vn.hust.unishare.web")
public class GlobalModelAdvice {

    @ModelAttribute
    public void addCommonAttributes(Model model,
                                    @AuthenticationPrincipal AppUserPrincipal principal) {
        if (principal != null) {
            model.addAttribute("currentUser", principal.getUser());
            model.addAttribute("isAdmin", principal.isAdmin());
        }

        model.addAttribute("currentYear", Year.now().getValue());
    }
}
