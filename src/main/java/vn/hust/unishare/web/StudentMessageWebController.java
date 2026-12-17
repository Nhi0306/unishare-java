package vn.hust.unishare.web;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import vn.hust.unishare.api.dto.ConversationResource;
import vn.hust.unishare.api.dto.MessageResource;
import vn.hust.unishare.domain.Conversation;
import vn.hust.unishare.security.AppUserPrincipal;
import vn.hust.unishare.service.ChatService;
import vn.hust.unishare.service.ValidationException;

import java.util.List;

@Controller
@RequestMapping("/student/messages")
@RequiredArgsConstructor
public class StudentMessageWebController {

    private final ChatService chatService;

    @GetMapping
    public String index(@AuthenticationPrincipal AppUserPrincipal principal, Model model) {
        model.addAttribute("conversations", chatService.listFor(principal.getUser()));
        model.addAttribute("active", "messages");
        return "student/messages/index";
    }

    @PostMapping
    public String start(@AuthenticationPrincipal AppUserPrincipal principal,
                        RedirectAttributes redirectAttributes) {
        ConversationResource conversation =
                chatService.openForStudent(principal.getUser(), null, null);

        return "redirect:/student/messages/" + conversation.getId();
    }

    @GetMapping("/{id}")
    public String show(@AuthenticationPrincipal AppUserPrincipal principal,
                       @PathVariable("id") Long id,
                       Model model) {

        Conversation conversation = chatService.getConversationFor(principal.getUser(), id);
        List<MessageResource> messages = chatService.messagesFor(principal.getUser(), id, null);

        model.addAttribute("conversation", conversation);
        model.addAttribute("messages", messages);
        model.addAttribute("lastMessageId", lastMessageId(messages));
        model.addAttribute("active", "messages");

        return "student/messages/show";
    }

    @PostMapping("/{id}")
    public String send(@AuthenticationPrincipal AppUserPrincipal principal,
                       @PathVariable("id") Long id,
                       @RequestParam("body") String body,
                       RedirectAttributes redirectAttributes) {
        try {
            chatService.send(principal.getUser(), id, body);
        } catch (ValidationException ex) {
            redirectAttributes.addFlashAttribute("error", ex.getMessage());
        }

        return "redirect:/student/messages/" + id;
    }

    @GetMapping("/{id}/poll")
    @ResponseBody
    public List<MessageResource> poll(@AuthenticationPrincipal AppUserPrincipal principal,
                                      @PathVariable("id") Long id,
                                      @RequestParam(value = "after_id", defaultValue = "0") long afterId) {
        return chatService.messagesFor(principal.getUser(), id, afterId);
    }

    private long lastMessageId(List<MessageResource> messages) {
        return messages.stream().mapToLong(MessageResource::getId).max().orElse(0L);
    }
}
