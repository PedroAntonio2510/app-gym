package com.gym.app.controller;

import com.gym.app.domain.User;
import com.gym.app.dto.WorkoutDtos.*;
import com.gym.app.service.WorkoutService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workouts")
@RequiredArgsConstructor
@Tag(name = "Treinos (modelos)")
public class WorkoutController {

    private final WorkoutService workoutService;

    @GetMapping
    public List<WorkoutResponse> list(@AuthenticationPrincipal User user) {
        return workoutService.list(user);
    }

    @GetMapping("/{id}")
    public WorkoutResponse get(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return workoutService.get(user, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutResponse create(@AuthenticationPrincipal User user, @RequestBody @Valid WorkoutRequest req) {
        return workoutService.create(user, req);
    }

    @PutMapping("/{id}")
    public WorkoutResponse update(@AuthenticationPrincipal User user, @PathVariable Long id,
                                  @RequestBody @Valid WorkoutRequest req) {
        return workoutService.update(user, id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User user, @PathVariable Long id) {
        workoutService.delete(user, id);
    }
}
