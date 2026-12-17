package vn.hust.unishare.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.hust.unishare.domain.Conversation;
import vn.hust.unishare.domain.ConversationStatus;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    @Query("select c from Conversation c join fetch c.student " +
            "where c.student.id = :studentId order by c.lastMessageAt desc")
    List<Conversation> findForStudent(@Param("studentId") Long studentId);

    @Query("select c from Conversation c join fetch c.student " +
            "order by c.lastMessageAt desc")
    List<Conversation> findAllForAdmin();

    @Query("select c from Conversation c join fetch c.student " +
            "left join fetch c.request where c.id = :id")
    Optional<Conversation> findDetailedById(@Param("id") Long id);

    Optional<Conversation> findFirstByStudentIdAndRequestIsNullAndStatusOrderByLastMessageAtDesc(
            Long studentId, ConversationStatus status);

    Optional<Conversation> findFirstByStudentIdAndRequestIdAndStatusOrderByLastMessageAtDesc(
            Long studentId, Long requestId, ConversationStatus status);
}
