package com.gym.app.repository;

import com.gym.app.domain.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    @Query("""
            select e from Exercise e
            where e.user is null or e.user.id = :userId
            order by lower(e.name) asc
            """)
    List<Exercise> findAllAccessibleByUser(@Param("userId") Long userId);

    @Query("""
            select e from Exercise e
            where e.id = :id and (e.user is null or e.user.id = :userId)
            """)
    Optional<Exercise> findAccessibleById(@Param("id") Long id, @Param("userId") Long userId);

    @Query("""
            select count(e) > 0 from Exercise e
            where (e.user is null or e.user.id = :userId)
              and lower(e.name) = lower(:name)
            """)
    boolean existsAccessibleByName(@Param("userId") Long userId, @Param("name") String name);
}
