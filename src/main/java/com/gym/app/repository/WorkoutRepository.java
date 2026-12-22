package com.gym.app.repository;

import com.gym.app.domain.Workout;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutRepository extends JpaRepository<Workout, Long> {
    List<Workout> findByUserIdOrderByNameAsc(Long userId);
    Optional<Workout> findByIdAndUserId(Long id, Long userId);
}
