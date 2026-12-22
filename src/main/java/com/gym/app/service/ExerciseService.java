package com.gym.app.service;

import com.gym.app.domain.Exercise;
import com.gym.app.domain.User;
import com.gym.app.dto.ExerciseDtos.*;
import com.gym.app.exception.BusinessException;
import com.gym.app.exception.NotFoundException;
import com.gym.app.repository.ExerciseRepository;
import com.gym.app.repository.SessionSetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ExerciseService {

    private final ExerciseRepository exerciseRepository;
    private final SessionSetRepository sessionSetRepository;

    @Transactional(readOnly = true)
    public List<ExerciseResponse> list(User user) {
        return exerciseRepository.findAllAccessibleByUser(user.getId()).stream()
                .map(ExerciseResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ExerciseResponse get(User user, Long id) {
        return ExerciseResponse.from(findAccessible(user, id));
    }

    @Transactional
    public ExerciseResponse create(User user, ExerciseRequest req) {
        String name = req.name().trim();
        if (exerciseRepository.existsAccessibleByName(user.getId(), name)) {
            throw new BusinessException("Já existe um exercício com esse nome");
        }
        Exercise e = new Exercise();
        e.setUser(user);
        e.setName(name);
        e.setMuscleGroup(req.muscleGroup());
        return ExerciseResponse.from(exerciseRepository.save(e));
    }

    @Transactional
    public ExerciseResponse update(User user, Long id, ExerciseRequest req) {
        Exercise e = findOwnedForModification(user, id);
        String name = req.name().trim();
        if (!e.getName().equalsIgnoreCase(name) && exerciseRepository.existsAccessibleByName(user.getId(), name)) {
            throw new BusinessException("Já existe um exercício com esse nome");
        }
        e.setName(name);
        e.setMuscleGroup(req.muscleGroup());
        return ExerciseResponse.from(e);
    }

    @Transactional
    public void delete(User user, Long id) {
        Exercise e = findOwnedForModification(user, id);
        try {
            exerciseRepository.delete(e);
            exerciseRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new BusinessException("Exercício está em uso em treinos ou sessões e não pode ser removido");
        }
    }

    @Transactional(readOnly = true)
    public List<ExerciseHistoryEntry> history(User user, Long id) {
        findAccessible(user, id);
        return sessionSetRepository.findHistory(user.getId(), id).stream()
                .map(s -> new ExerciseHistoryEntry(s.getSession().getId(), s.getSession().getPerformedAt(),
                        s.getSetNumber(), s.getReps(), s.getWeight()))
                .toList();
    }

    public Exercise findAccessible(User user, Long id) {
        return exerciseRepository.findAccessibleById(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Exercício não encontrado: " + id));
    }

    private Exercise findOwnedForModification(User user, Long id) {
        Exercise e = findAccessible(user, id);
        if (e.isDefault()) {
            throw new BusinessException("Exercícios padrão do sistema não podem ser editados ou removidos");
        }
        return e;
    }
}
