export type MuscleGroup =
  | 'CHEST' | 'BACK' | 'SHOULDERS' | 'BICEPS' | 'TRICEPS' | 'FOREARMS'
  | 'QUADRICEPS' | 'HAMSTRINGS' | 'GLUTES' | 'CALVES' | 'ABS' | 'FULL_BODY' | 'CARDIO' | 'OTHER';

export const MUSCLE_GROUPS: { value: MuscleGroup; label: string }[] = [
  { value: 'CHEST', label: 'Peito' },
  { value: 'BACK', label: 'Costas' },
  { value: 'SHOULDERS', label: 'Ombros' },
  { value: 'BICEPS', label: 'Bíceps' },
  { value: 'TRICEPS', label: 'Tríceps' },
  { value: 'FOREARMS', label: 'Antebraço' },
  { value: 'QUADRICEPS', label: 'Quadríceps' },
  { value: 'HAMSTRINGS', label: 'Posterior' },
  { value: 'GLUTES', label: 'Glúteos' },
  { value: 'CALVES', label: 'Panturrilha' },
  { value: 'ABS', label: 'Abdômen' },
  { value: 'FULL_BODY', label: 'Corpo inteiro' },
  { value: 'CARDIO', label: 'Cardio' },
  { value: 'OTHER', label: 'Outro' },
];

export const muscleLabel = (g: MuscleGroup) => MUSCLE_GROUPS.find((m) => m.value === g)?.label ?? g;

export type RecordType = 'MAX_WEIGHT' | 'LOAD_INCREASE';

export interface TokenResponse { token: string; type: string; expiresInMs: number; }
export interface UserResponse { id: number; name: string; email: string; }

export interface Exercise { id: number; name: string; muscleGroup: MuscleGroup; isDefault: boolean; }
export interface ExerciseRequest { name: string; muscleGroup: MuscleGroup; }
export interface ExerciseHistoryEntry {
  sessionId: number; performedAt: string; setNumber: number; reps: number; weight: number;
}

export interface WorkoutExercise {
  id: number; exerciseId: number; exerciseName: string; position: number;
  sets: number; reps: number; weight: number;
}
export interface Workout {
  id: number; name: string; description: string | null; createdAt: string; exercises: WorkoutExercise[];
}
export interface WorkoutRequest {
  name: string; description: string | null;
  exercises: { exerciseId: number; sets: number; reps: number; weight: number }[];
}

export interface SessionSet {
  id: number; exerciseId: number; exerciseName: string; setNumber: number; reps: number; weight: number;
}
export interface PersonalRecord {
  id: number; exerciseId: number; exerciseName: string; sessionId: number; type: RecordType;
  weight: number; previousWeight: number; reps: number; achievedAt: string;
}
export interface Session {
  id: number; workoutId: number | null; workoutName: string | null; performedAt: string;
  notes: string | null; sets: SessionSet[]; records: PersonalRecord[];
}
export interface SessionSummary {
  id: number; workoutId: number | null; workoutName: string | null; performedAt: string; totalSets: number;
}
export interface SessionRequest {
  workoutId: number | null; performedAt: string | null; notes: string | null;
  sets: { exerciseId: number; setNumber: number; reps: number; weight: number }[];
}
