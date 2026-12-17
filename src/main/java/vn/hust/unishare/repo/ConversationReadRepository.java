package vn.hust.unishare.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.hust.unishare.domain.ConversationRead;

import java.util.Optional;

public interface ConversationReadRepository extends JpaRepository<ConversationRead, Long> {

    Optional<ConversationRead> findByConversationIdAndUserId(Long conversationId, Long userId);
}
