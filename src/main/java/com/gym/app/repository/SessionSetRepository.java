package com.gym.app.repository;

import com.gym.app.domain.SessionSet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface SessionSetRepository extends JpaRepository<SessionSet, Long> {

    /** Maior carga já levantada no exercício antes da data informada (excluindo a sessão atual). */
    @Query("""
            select max(st.weight) from SessionSet st
            where st.session.user.id = :userId
              and st.exercise.id = :exerciseId
              and st.session.id <> :sessionId
              and st.session.performedAt < :before
            """)
    BigDecimal findMaxWeightBefore(@Param("userId") Long userId,
                                   @Param("exerciseId") Long exerciseId,
                                   @Param("sessionId") Long sessionId,
                                   @Param("before") LocalDateTime before);

    @Query("select max(st.weight) from SessionSet st where st.session.id = :sessionId and st.exercise.id = :exerciseId")
    BigDecimal findMaxWeightInSession(@Param("sessionId") Long sessionId, @Param("exerciseId") Long exerciseId);

    /** Histórico de séries de um exercício (mais recentes primeiro). */
    @Query("""
            select st from SessionSet st join fetch st.session s
            where s.user.id = :userId and st.exercise.id = :exerciseId
            order by s.performedAt desc, st.setNumber asc
            """)
    List<SessionSet> findHistory(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId);
}
