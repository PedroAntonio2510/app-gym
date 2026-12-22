package com.gym.app.controller;

import com.gym.app.domain.User;
import com.gym.app.dto.ExerciseDtos.*;
import com.gym.app.service.ExerciseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/exercises")
@RequiredArgsConstructor
@Tag(name = "Exercícios")
public class ExerciseController {

    private final ExerciseService exerciseService;

    @GetMapping
    public List<ExerciseResponse> list(@AuthenticationPrincipal User user) {
        return exerciseService.list(user);
    }

    @GetMapping("/{id}")
    public ExerciseResponse get(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return exerciseService.get(user, id);
    }

    @GetMapping("/{id}/history")
    @Operation(summary = "Histórico de séries executadas do exercício")
    public List<ExerciseHistoryEntry> history(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return exerciseService.history(user, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExerciseResponse create(@AuthenticationPrincipal User user, @RequestBody @Valid ExerciseRequest req) {
        return exerciseService.create(user, req);
    }

    @PutMapping("/{id}")
    public ExerciseResponse update(@AuthenticationPrincipal User user, @PathVariable Long id,
                                   @RequestBody @Valid ExerciseRequest req) {
        return exerciseService.update(user, id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User user, @PathVariable Long id) {
        exerciseService.delete(user, id);
    }
}
