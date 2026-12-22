package com.gym.app.service;

import com.gym.app.domain.*;
import com.gym.app.dto.SessionDtos.RecordResponse;
import com.gym.app.repository.PersonalRecordRepository;
import com.gym.app.repository.SessionSetRepository;
import com.gym.app.repository.WorkoutSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

/**
 * Regras de PR:
 * - MAX_WEIGHT: a maior carga da sessão no exercício supera a maior carga de todo o histórico anterior.
 * - LOAD_INCREASE: a maior carga da sessão supera a maior carga da última sessão em que o exercício foi feito.
 * A primeira vez que um exercício é registrado serve como base (não gera registro).
 */
@Service
@RequiredArgsConstructor
public class PersonalRecordService {

    private final PersonalRecordRepository recordRepository;
    private final SessionSetRepository sessionSetRepository;
    private final WorkoutSessionRepository sessionRepository;

    @Transactional
    public List<PersonalRecord> evaluate(WorkoutSession session) {
        Map<Exercise, SessionSet> bestSetByExercise = new LinkedHashMap<>();
        for (SessionSet set : session.getSets()) {
            bestSetByExercise.merge(set.getExercise(), set,
                    (a, b) -> b.getWeight().compareTo(a.getWeight()) > 0 ? b : a);
        }

        Long userId = session.getUser().getId();
        List<PersonalRecord> records = new ArrayList<>();

        bestSetByExercise.forEach((exercise, best) -> {
            BigDecimal historicalMax = sessionSetRepository.findMaxWeightBefore(
                    userId, exercise.getId(), session.getId(), session.getPerformedAt());
            if (historicalMax != null && best.getWeight().compareTo(historicalMax) > 0) {
                records.add(build(session, best, RecordType.MAX_WEIGHT, historicalMax));
            }

            sessionRepository.findPreviousSessionsWithExercise(userId, exercise.getId(), session.getId(),
                            session.getPerformedAt(), PageRequest.of(0, 1))
                    .stream().findFirst()
                    .map(prev -> sessionSetRepository.findMaxWeightInSession(prev.getId(), exercise.getId()))
                    .filter(lastMax -> best.getWeight().compareTo(lastMax) > 0)
                    .ifPresent(lastMax -> records.add(build(session, best, RecordType.LOAD_INCREASE, lastMax)));
        });

        return recordRepository.saveAll(records);
    }

    @Transactional(readOnly = true)
    public List<RecordResponse> search(User user, Long exerciseId, RecordType type) {
        return recordRepository.search(user.getId(), exerciseId, type).stream()
                .map(RecordResponse::from).toList();
    }

    private PersonalRecord build(WorkoutSession session, SessionSet set, RecordType type, BigDecimal previous) {
        PersonalRecord pr = new PersonalRecord();
        pr.setUser(session.getUser());
        pr.setExercise(set.getExercise());
        pr.setSession(session);
        pr.setType(type);
        pr.setWeight(set.getWeight());
        pr.setPreviousWeight(previous);
        pr.setReps(set.getReps());
        pr.setAchievedAt(session.getPerformedAt());
        return pr;
    }
}
