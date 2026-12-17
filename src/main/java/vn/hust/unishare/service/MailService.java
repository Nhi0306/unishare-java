package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import vn.hust.unishare.domain.User;

/**
 * Gửi email hệ thống. Nếu chưa cấu hình SMTP, mã OTP được ghi ra log
 * để tiện cho việc chạy demo ở máy local.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${unishare.mail.from:no-reply@unishare.local}")
    private String fromAddress;

    @Value("${unishare.mail.log-codes:true}")
    private boolean logCodes;

    public void sendPasswordResetCode(User user, String code) {
        String subject = "UniShare - Mã đặt lại mật khẩu";
        String body = "Xin chào " + user.getName() + ",\n\n"
                + "Mã đặt lại mật khẩu UniShare của bạn là: " + code + "\n"
                + "Mã có hiệu lực trong 15 phút và chỉ được dùng một lần.\n\n"
                + "Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.\n\n"
                + "UniShare";

        JavaMailSender sender = mailSenderProvider.getIfAvailable();

        if (sender != null) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(fromAddress);
                message.setTo(user.getEmail());
                message.setSubject(subject);
                message.setText(body);
                sender.send(message);
                debugCode(user.getEmail(), code, "email");
                return;
            } catch (MailException ex) {
                log.warn("Không gửi được email OTP cho {}: {}", user.getEmail(), ex.getMessage());
            }
        }

        if (logCodes) {
            debugCode(user.getEmail(), code, "log");
        } else {
            log.warn("Chưa cấu hình SMTP và unishare.mail.log-codes=false; "
                    + "không thể gửi mã đặt lại mật khẩu cho {}", user.getEmail());
        }
    }

    private void debugCode(String email, String code, String channel) {
        if (logCodes) {
            log.info("=== UniShare password reset code for {} ({}): {} ===", email, channel, code);
        }
    }
}
