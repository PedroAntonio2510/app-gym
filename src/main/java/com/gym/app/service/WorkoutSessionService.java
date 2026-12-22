package com.gym.app.service;

import com.gym.app.domain.SessionSet;
import com.gym.app.domain.User;
import com.gym.app.domain.WorkoutSession;
import com.gym.app.dto.SessionDtos.*;
import com.gym.app.exception.NotFoundException;
import com.gym.app.repository.PersonalRecordRepository;
import com.gym.app.repository.WorkoutSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkoutSessionService {

    private final WorkoutSessionRepository sessionRepository;
    private final PersonalRecordRepository recordRepository;
    private final WorkoutService workoutService;
    private final ExerciseService exerciseService;
    private final PersonalRecordService personalRecordService;

    @Transactional
    public SessionResponse create(User user, SessionRequest req) {
        WorkoutSession session = new WorkoutSession();
        session.setUser(user);
        session.setPerformedAt(req.performedAt() != null ? req.performedAt() : LocalDateTime.now());
        session.setNotes(req.notes());
        if (req.workoutId() != null) {
            session.setWorkout(workoutService.findOwned(user, req.workoutId()));
        }
        for (SessionSetRequest r : req.sets()) {
            SessionSet set = new SessionSet();
            set.setExercise(exerciseService.findAccessible(user, r.exerciseId()));
            set.setSetNumber(r.setNumber());
            set.setReps(r.reps());
            set.setWeight(r.weight());
            session.addSet(set);
        }
        session = sessionRepository.saveAndFlush(session);
        var records = personalRecordService.evaluate(session);
        return SessionResponse.from(session, records);
    }

    @Transactional(readOnly = true)
    public List<SessionSummaryResponse> list(User user) {
        return sessionRepository.findByUserIdOrderByPerformedAtDesc(user.getId()).stream()
                .map(SessionSummaryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public SessionResponse get(User user, Long id) {
        WorkoutSession session = findOwned(user, id);
        return SessionResponse.from(session, recordRepository.findBySessionId(id));
    }

    @Transactional
    public void delete(User user, Long id) {
        WorkoutSession session = findOwned(user, id);
        recordRepository.deleteBySessionId(id);
        sessionRepository.delete(session);
    }

    private WorkoutSession findOwned(User user, Long id) {
        return sessionRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Sessão não encontrada: " + id));
    }
}
