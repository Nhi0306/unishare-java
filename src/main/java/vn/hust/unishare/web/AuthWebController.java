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
import vn.hust.unishare.service.PasswordResetService;
import vn.hust.unishare.service.ValidationException;
import vn.hust.unishare.web.form.ForgotPasswordForm;
import vn.hust.unishare.web.form.RegisterForm;
import vn.hust.unishare.web.form.ResetPasswordForm;

import javax.servlet.http.HttpServletRequest;
import javax.validation.Valid;

@Controller
@RequiredArgsConstructor
public class AuthWebController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final AuthenticationManager authenticationManager;

    @GetMapping("/login")
    public String showLogin(@RequestParam(value = "error", required = false) String error,
                            @RequestParam(value = "logout", required = false) String logout,
                            @RequestParam(value = "reset", required = false) String reset,
                            Model model) {
        if (error != null) {
            model.addAttribute("error", "Email hoặc mật khẩu không chính xác.");
        }
        if (logout != null) {
            model.addAttribute("notice", "Bạn đã đăng xuất khỏi UniShare.");
        }
        if (reset != null) {
            model.addAttribute("notice",
                    "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.");
        }
        return "auth/login";
    }

    @GetMapping("/forgot-password")
    public String showForgotPassword(Model model) {
        if (!model.containsAttribute("form")) {
            model.addAttribute("form", new ForgotPasswordForm());
        }
        return "auth/forgot-password";
    }

    @PostMapping("/forgot-password")
    public String forgotPassword(@Valid @ModelAttribute("form") ForgotPasswordForm form,
                                 BindingResult binding,
                                 RedirectAttributes redirectAttributes) {
        if (binding.hasErrors()) {
            return "auth/forgot-password";
        }

        passwordResetService.requestCode(form.getEmail());

        redirectAttributes.addFlashAttribute("notice",
                "Nếu email tồn tại, mã đặt lại mật khẩu đã được gửi. "
                        + "Vui lòng kiểm tra email và nhập mã bên dưới.");
        redirectAttributes.addAttribute("email", form.getEmail().trim());

        return "redirect:/reset-password";
    }

    @GetMapping("/reset-password")
    public String showResetPassword(
            @RequestParam(value = "email", required = false) String email,
            Model model) {
        if (!model.containsAttribute("form")) {
            ResetPasswordForm form = new ResetPasswordForm();
            form.setEmail(email == null ? "" : email);
            model.addAttribute("form", form);
        }
        return "auth/reset-password";
    }

    @PostMapping("/reset-password")
    public String resetPassword(@Valid @ModelAttribute("form") ResetPasswordForm form,
                                BindingResult binding,
                                Model model,
                                RedirectAttributes redirectAttributes) {
        if (form.getPassword() != null
                && !form.getPassword().equals(form.getPasswordConfirmation())) {
            binding.rejectValue("passwordConfirmation", "mismatch",
                    "Mật khẩu xác nhận không khớp.");
        }

        if (binding.hasErrors()) {
            return "auth/reset-password";
        }

        try {
            passwordResetService.reset(
                    form.getEmail(),
                    form.getCode(),
                    form.getPassword(),
                    form.getPasswordConfirmation());
        } catch (ValidationException ex) {
            model.addAttribute("error", ex.getMessage());
            return "auth/reset-password";
        }

        redirectAttributes.addFlashAttribute("success",
                "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.");

        return "redirect:/login?reset";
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
