package com.gym.app.repository;

import com.gym.app.domain.PersonalRecord;
import com.gym.app.domain.RecordType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PersonalRecordRepository extends JpaRepository<PersonalRecord, Long> {

    @Query("""
            select pr from PersonalRecord pr join fetch pr.exercise
            where pr.user.id = :userId
              and (:exerciseId is null or pr.exercise.id = :exerciseId)
              and (:type is null or pr.type = :type)
            order by pr.achievedAt desc
            """)
    List<PersonalRecord> search(@Param("userId") Long userId,
                                @Param("exerciseId") Long exerciseId,
                                @Param("type") RecordType type);

    @Query("select pr from PersonalRecord pr join fetch pr.exercise where pr.session.id = :sessionId")
    List<PersonalRecord> findBySessionId(@Param("sessionId") Long sessionId);

    @Modifying
    @Query("delete from PersonalRecord pr where pr.session.id = :sessionId")
    void deleteBySessionId(@Param("sessionId") Long sessionId);
}
