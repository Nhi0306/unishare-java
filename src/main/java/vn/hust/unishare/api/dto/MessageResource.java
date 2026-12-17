package vn.hust.unishare.api.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;
import vn.hust.unishare.domain.Message;
import vn.hust.unishare.domain.User;

import java.time.Instant;

@Getter
@Builder
public class MessageResource {

    private final Long id;

    @JsonProperty("conversation_id")
    private final Long conversationId;

    private final UserResource.Summary sender;

    private final String body;

    @JsonProperty("created_at")
    private final Instant createdAt;

    @JsonProperty("is_mine")
    private final boolean mine;

    public static MessageResource from(Message message, Long currentUserId) {
        User sender = message.getSender();

        return MessageResource.builder()
                .id(message.getId())
                .conversationId(message.getConversation().getId())
                .sender(UserResource.Summary.from(sender))
                .body(message.getBody())
                .createdAt(message.getCreatedAt())
                .mine(sender != null && sender.getId().equals(currentUserId))
                .build();
    }
}
