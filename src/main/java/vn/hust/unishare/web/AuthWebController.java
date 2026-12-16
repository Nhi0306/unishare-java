package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.domain.User;
import vn.hust.unishare.service.AuthService;
import vn.hust.unishare.service.ValidationException;
import vn.hust.unishare.web.form.RegisterForm;

import javax.servlet.http.HttpServletRequest;
import javax.validation.Valid;

@Controller
@RequiredArgsConstructor
public class AuthWebController {

    private final AuthService authService;
    private final AuthenticationManager authenticationManager;

    @GetMapping("/login")
    public String showLogin(@RequestParam(value = "error", required = false) String error,
                            @RequestParam(value = "logout", required = false) String logout,
                            Model model) {
        if (error != null) {
            model.addAttribute("error", "Email hoặc mật khẩu không chính xác.");
        }
        if (logout != null) {
            model.addAttribute("notice", "Bạn đã đăng xuất khỏi UniShare.");
        }
        return "auth/login";
    }

    @GetMapping("/register")
    public String showRegister(Model model) {
        if (!model.containsAttribute("form")) {
            model.addAttribute("form", new RegisterForm());
        }
        return "auth/register";
    }

    @PostMapping("/register")
    public String register(@Valid @ModelAttribute("form") RegisterForm form,
                           BindingResult binding,
                           HttpServletRequest request,
                           RedirectAttributes redirectAttributes) {

        if (!form.getPassword().equals(form.getPasswordConfirmation())) {
            binding.rejectValue("passwordConfirmation", "mismatch", "Mật khẩu xác nhận không khớp.");
        }

        if (binding.hasErrors()) {
            return "auth/register";
        }

        try {
            authService.register(form.getName(), form.getEmail(), form.getPassword());
        } catch (ValidationException ex) {
            binding.rejectValue("email", "duplicate", ex.getMessage());
            return "auth/register";
        }

        authenticate(request, form.getEmail(), form.getPassword());

        redirectAttributes.addFlashAttribute("success",
                "Tạo tài khoản thành công. Chào mừng bạn đến với UniShare!");

        return "redirect:/dashboard";
    }

    private void authenticate(HttpServletRequest request, String email, String password) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);

        request.getSession(true).setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
    }
}
