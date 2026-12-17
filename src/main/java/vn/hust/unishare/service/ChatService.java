package vn.hust.unishare.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.hust.unishare.api.dto.ConversationResource;
import vn.hust.unishare.api.dto.MessageResource;
import vn.hust.unishare.domain.*;
import vn.hust.unishare.repo.*;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int MAX_MESSAGE_LENGTH = 2000;

    private final ConversationRepository conversationRepository;
    private final ConversationReadRepository readRepository;
    private final MessageRepository messageRepository;
    private final DocumentRequestRepository requestRepository;

    @Transactional(readOnly = true)
    public List<ConversationResource> listFor(User current) {
        List<Conversation> conversations = current.isAdmin()
                ? conversationRepository.findAllForAdmin()
                : conversationRepository.findForStudent(current.getId());

        return conversations.stream()
                .map(conversation -> toResource(conversation, current))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public long unreadCount(User current) {
        List<Conversation> conversations = current.isAdmin()
                ? conversationRepository.findAllForAdmin()
                : conversationRepository.findForStudent(current.getId());

        return conversations.stream()
                .mapToLong(conversation -> unreadFor(conversation, current))
                .sum();
    }

    @Transactional
    public ConversationResource openForStudent(User student, Long requestId, String rawSubject) {
        if (student.isAdmin()) {
            throw new ValidationException("role",
                    "Chỉ sinh viên mới có thể bắt đầu hội thoại với admin.");
        }

        DocumentRequest request = null;
        Conversation conversation;

        if (requestId != null) {
            request = requestRepository.findDetailedById(requestId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Không tìm thấy yêu cầu tài liệu."));

            if (!request.getUser().getId().equals(student.getId())) {
                throw new ValidationException("request_id",
                        "Bạn chỉ có thể trao đổi về yêu cầu của mình.");
            }

            conversation = conversationRepository
                    .findFirstByStudentIdAndRequestIdAndStatusOrderByLastMessageAtDesc(
                            student.getId(), requestId, ConversationStatus.OPEN)
                    .orElse(null);
        } else {
            conversation = conversationRepository
                    .findFirstByStudentIdAndRequestIsNullAndStatusOrderByLastMessageAtDesc(
                            student.getId(), ConversationStatus.OPEN)
                    .orElse(null);
        }

        if (conversation == null) {
            conversation = new Conversation();
            conversation.setStudent(student);
            conversation.setRequest(request);
            conversation.setSubject(defaultSubject(request, rawSubject));
            conversation.setStatus(ConversationStatus.OPEN);
            conversation.setLastMessageAt(Instant.now());
            conversation = conversationRepository.save(conversation);
        }

        return toResource(conversation, student);
    }

    @Transactional
    public List<MessageResource> messagesFor(User current, Long conversationId, Long afterId) {
        Conversation conversation = requireConversation(current, conversationId);

        List<Message> messages = afterId == null
                ? messageRepository.findAllDetailed(conversationId)
                : messageRepository.findAfterDetailed(conversationId, afterId);

        if (!messages.isEmpty()) {
            markReadInternal(conversation, current);
        }

        return messages.stream()
                .map(message -> MessageResource.from(message, current.getId()))
                .collect(Collectors.toList());
    }

    @Transactional
    public MessageResource send(User current, Long conversationId, String rawBody) {
        Conversation conversation = requireConversation(current, conversationId);

        if (conversation.getStatus() == ConversationStatus.CLOSED) {
            throw new ValidationException("body", "Hội thoại này đã được đóng.");
        }

        String body = rawBody == null ? "" : rawBody.trim();

        if (body.isEmpty()) {
            throw new ValidationException("body", "Vui lòng nhập nội dung tin nhắn.");
        }

        if (body.length() > MAX_MESSAGE_LENGTH) {
            throw new ValidationException("body",
                    "Tin nhắn không được vượt quá 2000 ký tự.");
        }

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(current);
        message.setBody(body);
        message = messageRepository.save(message);

        conversation.setLastMessageAt(message.getCreatedAt() == null
                ? Instant.now() : message.getCreatedAt());
        conversationRepository.save(conversation);

        markReadInternal(conversation, current);

        return MessageResource.from(message, current.getId());
    }

    @Transactional
    public Conversation getConversationFor(User current, Long conversationId) {
        return requireConversation(current, conversationId);
    }

    @Transactional
    public void markRead(User current, Long conversationId) {
        Conversation conversation = requireConversation(current, conversationId);
        markReadInternal(conversation, current);
    }

    private Conversation requireConversation(User current, Long conversationId) {
        Conversation conversation = conversationRepository.findDetailedById(conversationId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hội thoại."));

        if (!current.isAdmin()
                && !conversation.getStudent().getId().equals(current.getId())) {
            throw new ResourceNotFoundException("Không tìm thấy hội thoại.");
        }

        return conversation;
    }

    private void markReadInternal(Conversation conversation, User current) {
        ConversationRead read = readRepository
                .findByConversationIdAndUserId(conversation.getId(), current.getId())
                .orElseGet(() -> {
                    ConversationRead created = new ConversationRead();
                    created.setConversation(conversation);
                    created.setUser(current);
                    return created;
                });

        read.setLastReadAt(Instant.now());
        readRepository.save(read);
    }

    private ConversationResource toResource(Conversation conversation, User current) {
        String lastMessage = messageRepository
                .findFirstByConversationIdOrderByCreatedAtDescIdDesc(conversation.getId())
                .map(Message::getBody)
                .orElse("");

        return ConversationResource.from(
                conversation, lastMessage, unreadFor(conversation, current));
    }

    private long unreadFor(Conversation conversation, User current) {
        Instant lastRead = readRepository
                .findByConversationIdAndUserId(conversation.getId(), current.getId())
                .map(ConversationRead::getLastReadAt)
                .orElse(Instant.EPOCH);

        return messageRepository.countByConversationIdAndSenderIdNotAndCreatedAtAfter(
                conversation.getId(), current.getId(), lastRead);
    }

    private String defaultSubject(DocumentRequest request, String rawSubject) {
        String subject = rawSubject == null ? "" : rawSubject.trim();

        if (subject.isEmpty()) {
            subject = request == null
                    ? "Hỗ trợ từ UniShare"
                    : "Trao đổi về yêu cầu: " + request.getTitle();
        }

        if (subject.length() > 255) {
            subject = subject.substring(0, 255);
        }

        return subject;
    }
}
