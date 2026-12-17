package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.Conversation;

import java.time.Instant;

@Getter
@Builder
public class ConversationResource {

    private final Long id;

    private final String subject;

    private final String status;

    private final UserResource.Summary student;

    @JsonProperty("request_id")
    private final Long requestId;

    @JsonProperty("last_message")
    private final String lastMessage;

    @JsonProperty("last_message_at")
    private final Instant lastMessageAt;

    @JsonProperty("unread_count")
    private final long unreadCount;

    @JsonProperty("created_at")
    private final Instant createdAt;

    public static ConversationResource from(Conversation conversation,
                                             String lastMessage,
                                             long unreadCount) {
        return ConversationResource.builder()
                .id(conversation.getId())
                .subject(conversation.getSubject())
                .status(conversation.getStatus().name().toLowerCase())
                .student(UserResource.Summary.from(conversation.getStudent()))
                .requestId(conversation.getRequest() == null
                        ? null : conversation.getRequest().getId())
                .lastMessage(lastMessage)
                .lastMessageAt(conversation.getLastMessageAt())
                .unreadCount(unreadCount)
                .createdAt(conversation.getCreatedAt())
                .build();
    }
}
