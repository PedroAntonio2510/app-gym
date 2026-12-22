package com.gym.app.dto;

import com.gym.app.domain.Exercise;
import com.gym.app.domain.MuscleGroup;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class ExerciseDtos {

    private ExerciseDtos() {
    }

    public record ExerciseRequest(
            @NotBlank @Size(max = 120) String name,
            @NotNull MuscleGroup muscleGroup) {
    }

    public record ExerciseResponse(Long id, String name, MuscleGroup muscleGroup, boolean isDefault) {
        public static ExerciseResponse from(Exercise e) {
            return new ExerciseResponse(e.getId(), e.getName(), e.getMuscleGroup(), e.isDefault());
        }
    }

    public record ExerciseHistoryEntry(Long sessionId, LocalDateTime performedAt,
                                       Integer setNumber, Integer reps, BigDecimal weight) {
    }
}
