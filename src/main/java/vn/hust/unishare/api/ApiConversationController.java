package vn.hust.unishare.api;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.hust.unishare.api.dto.ConversationPayload;
import vn.hust.unishare.api.dto.ConversationResource;
import vn.hust.unishare.api.dto.MessagePayload;
import vn.hust.unishare.api.dto.MessageResource;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ChatService;

import javax.validation.Valid;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class ApiConversationController {

    private final ChatService chatService;

    @GetMapping
    public Map<String, Object> index(@AuthenticationPrincipal AppUserPrincipal principal) {
        return Map.of("data", chatService.listFor(principal.getUser()));
    }

    @GetMapping("/unread-count")
    public Map<String, Object> unreadCount(
            @AuthenticationPrincipal AppUserPrincipal principal) {
        return Map.of("unread_count", chatService.unreadCount(principal.getUser()));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> store(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @RequestBody(required = false) ConversationPayload payload) {

        ConversationPayload safePayload = payload == null ? new ConversationPayload() : payload;

        ConversationResource conversation = chatService.openForStudent(
                principal.getUser(), safePayload.getRequestId(), safePayload.getSubject());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Đã mở hội thoại với admin.",
                "data", conversation));
    }

    @GetMapping("/{id}/messages")
    public Map<String, Object> messages(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable("id") Long id,
            @RequestParam(value = "after_id", required = false) Long afterId) {

        List<MessageResource> messages = chatService.messagesFor(
                principal.getUser(), id, afterId);

        return Map.of("data", messages);
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<Map<String, Object>> send(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable("id") Long id,
            @Valid @RequestBody MessagePayload payload) {

        MessageResource message = chatService.send(
                principal.getUser(), id, payload.getBody());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("data", message));
    }

    @PostMapping("/{id}/read")
    public Map<String, Object> markRead(
            @AuthenticationPrincipal AppUserPrincipal principal,
            @PathVariable("id") Long id) {

        chatService.markRead(principal.getUser(), id);
        return Map.of("message", "Đã đánh dấu hội thoại là đã đọc.");
    }
}
