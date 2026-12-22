package com.gym.app.dto;

import com.gym.app.domain.Workout;
import com.gym.app.domain.WorkoutExercise;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class WorkoutDtos {

    private WorkoutDtos() {
    }

    public record WorkoutExerciseRequest(
            @NotNull Long exerciseId,
            @NotNull @Min(1) Integer sets,
            @NotBlank @Pattern(regexp = "^\\s*\\d{1,3}(\\s*-\\s*\\d{1,3})?\\s*$",
                    message = "Informe um número (ex: 10) ou faixa de repetições (ex: 5 - 7)") String reps,
            @NotNull @DecimalMin("0.0") BigDecimal weight,
            @Min(value = 0, message = "O tempo de descanso não pode ser negativo")
            @Max(value = 360, message = "O tempo máximo de descanso é de 6 minutos (360 segundos)") Integer restSeconds) {
    }

    public record WorkoutRequest(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 500) String description,
            @NotEmpty List<@Valid WorkoutExerciseRequest> exercises) {
    }

    public record WorkoutExerciseResponse(Long id, Long exerciseId, String exerciseName, Integer position,
                                          Integer sets, String reps, BigDecimal weight, Integer restSeconds) {
        public static WorkoutExerciseResponse from(WorkoutExercise we) {
            return new WorkoutExerciseResponse(we.getId(), we.getExercise().getId(), we.getExercise().getName(),
                    we.getPosition(), we.getSets(), we.getReps(), we.getWeight(), we.getRestSeconds());
        }
    }

    public record WorkoutResponse(Long id, String name, String description, LocalDateTime createdAt,
                                  List<WorkoutExerciseResponse> exercises) {
        public static WorkoutResponse from(Workout w) {
            return new WorkoutResponse(w.getId(), w.getName(), w.getDescription(), w.getCreatedAt(),
                    w.getExercises().stream().map(WorkoutExerciseResponse::from).toList());
        }
    }
}
