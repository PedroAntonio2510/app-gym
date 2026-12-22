ALTER TABLE workout_exercises
    ALTER COLUMN reps TYPE VARCHAR(20) USING reps::VARCHAR(20);

ALTER TABLE workout_exercises
    ADD COLUMN rest_seconds INT;

ALTER TABLE workout_exercises
    ADD CONSTRAINT chk_workout_exercise_rest_seconds
    CHECK (rest_seconds IS NULL OR (rest_seconds >= 0 AND rest_seconds <= 360));
