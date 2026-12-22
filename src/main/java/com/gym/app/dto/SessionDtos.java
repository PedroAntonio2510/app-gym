package com.gym.app.dto;

import com.gym.app.domain.PersonalRecord;
import com.gym.app.domain.RecordType;
import com.gym.app.domain.SessionSet;
import com.gym.app.domain.WorkoutSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class SessionDtos {

    private SessionDtos() {
    }

    public record SessionSetRequest(
            @NotNull Long exerciseId,
            @NotNull @Min(1) Integer setNumber,
            @NotNull @Min(0) Integer reps,
            @NotNull @DecimalMin("0.0") BigDecimal weight) {
    }

    public record SessionRequest(
            Long workoutId,
            LocalDateTime performedAt,
            @Size(max = 500) String notes,
            @NotEmpty List<@Valid SessionSetRequest> sets) {
    }

    public record SessionSetResponse(Long id, Long exerciseId, String exerciseName,
                                     Integer setNumber, Integer reps, BigDecimal weight) {
        public static SessionSetResponse from(SessionSet s) {
            return new SessionSetResponse(s.getId(), s.getExercise().getId(), s.getExercise().getName(),
                    s.getSetNumber(), s.getReps(), s.getWeight());
        }
    }

    public record RecordResponse(Long id, Long exerciseId, String exerciseName, Long sessionId, RecordType type,
                                 BigDecimal weight, BigDecimal previousWeight, Integer reps,
                                 LocalDateTime achievedAt) {
        public static RecordResponse from(PersonalRecord pr) {
            return new RecordResponse(pr.getId(), pr.getExercise().getId(), pr.getExercise().getName(),
                    pr.getSession().getId(), pr.getType(), pr.getWeight(), pr.getPreviousWeight(),
                    pr.getReps(), pr.getAchievedAt());
        }
    }

    public record SessionResponse(Long id, Long workoutId, String workoutName, LocalDateTime performedAt,
                                  String notes, List<SessionSetResponse> sets, List<RecordResponse> records) {
        public static SessionResponse from(WorkoutSession s, List<PersonalRecord> records) {
            return new SessionResponse(s.getId(),
                    s.getWorkout() != null ? s.getWorkout().getId() : null,
                    s.getWorkout() != null ? s.getWorkout().getName() : null,
                    s.getPerformedAt(), s.getNotes(),
                    s.getSets().stream().map(SessionSetResponse::from).toList(),
                    records.stream().map(RecordResponse::from).toList());
        }
    }

    public record SessionSummaryResponse(Long id, Long workoutId, String workoutName,
                                         LocalDateTime performedAt, int totalSets) {
        public static SessionSummaryResponse from(WorkoutSession s) {
            return new SessionSummaryResponse(s.getId(),
                    s.getWorkout() != null ? s.getWorkout().getId() : null,
                    s.getWorkout() != null ? s.getWorkout().getName() : null,
                    s.getPerformedAt(), s.getSets().size());
        }
    }
}
