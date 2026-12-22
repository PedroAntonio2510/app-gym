package com.gym.app.controller;

import com.gym.app.domain.RecordType;
import com.gym.app.domain.User;
import com.gym.app.dto.SessionDtos.RecordResponse;
import com.gym.app.service.PersonalRecordService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/records")
@RequiredArgsConstructor
@Tag(name = "PRs e evolução de carga")
public class PersonalRecordController {

    private final PersonalRecordService recordService;

    @GetMapping
    @Operation(summary = "Lista PRs (MAX_WEIGHT) e aumentos de carga (LOAD_INCREASE)")
    public List<RecordResponse> list(@AuthenticationPrincipal User user,
                                     @RequestParam(required = false) Long exerciseId,
                                     @RequestParam(required = false) RecordType type) {
        return recordService.search(user, exerciseId, type);
    }
}
