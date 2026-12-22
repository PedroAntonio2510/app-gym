package com.gym.app.repository;

import com.gym.app.domain.WorkoutSession;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {

    List<WorkoutSession> findByUserIdOrderByPerformedAtDesc(Long userId);

    Optional<WorkoutSession> findByIdAndUserId(Long id, Long userId);

    /** Sessões anteriores (mais recentes primeiro) em que o exercício foi realizado. */
    @Query("""
            select st.session from SessionSet st
            where st.session.user.id = :userId
              and st.exercise.id = :exerciseId
              and st.session.id <> :sessionId
              and st.session.performedAt < :before
            order by st.session.performedAt desc
            """)
    List<WorkoutSession> findPreviousSessionsWithExercise(@Param("userId") Long userId,
                                                          @Param("exerciseId") Long exerciseId,
                                                          @Param("sessionId") Long sessionId,
                                                          @Param("before") LocalDateTime before,
                                                          Pageable pageable);
}
