package vn.hust.unishare.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.hust.unishare.domain.Message;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("select m from Message m join fetch m.sender " +
            "where m.conversation.id = :conversationId " +
            "order by m.createdAt asc, m.id asc")
    List<Message> findAllDetailed(@Param("conversationId") Long conversationId);

    @Query("select m from Message m join fetch m.sender " +
            "where m.conversation.id = :conversationId and m.id > :afterId " +
            "order by m.createdAt asc, m.id asc")
    List<Message> findAfterDetailed(@Param("conversationId") Long conversationId,
                                    @Param("afterId") Long afterId);

    Optional<Message> findFirstByConversationIdOrderByCreatedAtDescIdDesc(Long conversationId);

    long countByConversationIdAndSenderIdNotAndCreatedAtAfter(
            Long conversationId, Long senderId, Instant after);
}
