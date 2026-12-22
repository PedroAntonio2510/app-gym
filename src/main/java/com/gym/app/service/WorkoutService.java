package com.gym.app.service;

import com.gym.app.domain.User;
import com.gym.app.domain.Workout;
import com.gym.app.domain.WorkoutExercise;
import com.gym.app.dto.WorkoutDtos.*;
import com.gym.app.exception.BusinessException;
import com.gym.app.exception.NotFoundException;
import com.gym.app.repository.WorkoutRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkoutService {

    private final WorkoutRepository workoutRepository;
    private final ExerciseService exerciseService;

    @Transactional(readOnly = true)
    public List<WorkoutResponse> list(User user) {
        return workoutRepository.findByUserIdOrderByNameAsc(user.getId()).stream()
                .map(WorkoutResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public WorkoutResponse get(User user, Long id) {
        return WorkoutResponse.from(findOwned(user, id));
    }

    @Transactional
    public WorkoutResponse create(User user, WorkoutRequest req) {
        Workout w = new Workout();
        w.setUser(user);
        apply(user, w, req);
        return WorkoutResponse.from(workoutRepository.save(w));
    }

    @Transactional
    public WorkoutResponse update(User user, Long id, WorkoutRequest req) {
        Workout w = findOwned(user, id);
        apply(user, w, req);
        return WorkoutResponse.from(workoutRepository.saveAndFlush(w));
    }

    @Transactional
    public void delete(User user, Long id) {
        workoutRepository.delete(findOwned(user, id));
    }

    public Workout findOwned(User user, Long id) {
        return workoutRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Treino não encontrado: " + id));
    }

    private void apply(User user, Workout w, WorkoutRequest req) {
        w.setName(req.name().trim());
        w.setDescription(req.description());
        List<WorkoutExercise> items = new ArrayList<>();
        int position = 1;
        for (WorkoutExerciseRequest r : req.exercises()) {
            WorkoutExercise we = new WorkoutExercise();
            we.setExercise(exerciseService.findAccessible(user, r.exerciseId()));
            we.setPosition(position++);
            we.setSets(r.sets());
            we.setReps(normalizeReps(r.reps()));
            we.setWeight(r.weight());
            we.setRestSeconds(r.restSeconds());
            items.add(we);
        }
        w.replaceExercises(items);
    }

    private String normalizeReps(String raw) {
        String[] parts = raw.trim().split("\\s*-\\s*");
        int min = Integer.parseInt(parts[0]);
        if (min < 1) {
            throw new BusinessException("As repetições devem ser maiores que zero");
        }
        if (parts.length == 1) {
            return String.valueOf(min);
        }
        int max = Integer.parseInt(parts[1]);
        if (max < min) {
            throw new BusinessException("Na faixa de repetições, o valor máximo deve ser maior ou igual ao mínimo");
        }
        return min == max ? String.valueOf(min) : min + " - " + max;
    }
}
