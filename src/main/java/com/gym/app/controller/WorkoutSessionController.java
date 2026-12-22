package com.gym.app.controller;

import com.gym.app.domain.User;
import com.gym.app.dto.SessionDtos.*;
import com.gym.app.service.WorkoutSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
@Tag(name = "Sessões de treino")
public class WorkoutSessionController {

    private final WorkoutSessionService sessionService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra um treino executado e retorna os PRs/aumentos de carga conquistados")
    public SessionResponse create(@AuthenticationPrincipal User user, @RequestBody @Valid SessionRequest req) {
        return sessionService.create(user, req);
    }

    @GetMapping
    public List<SessionSummaryResponse> list(@AuthenticationPrincipal User user) {
        return sessionService.list(user);
    }

    @GetMapping("/{id}")
    public SessionResponse get(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return sessionService.get(user, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User user, @PathVariable Long id) {
        sessionService.delete(user, id);
    }
}
