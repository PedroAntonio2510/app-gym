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
  sets: number; reps: string; weight: number; restSeconds: number | null;
}
export interface Workout {
  id: number; name: string; description: string | null; createdAt: string; exercises: WorkoutExercise[];
}
export interface WorkoutRequest {
  name: string; description: string | null;
  exercises: { exerciseId: number; sets: number; reps: string; weight: number; restSeconds: number | null }[];
}

export const REST_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Sem descanso' },
  { value: 30, label: '30s' },
  { value: 45, label: '45s' },
  { value: 60, label: '1 min' },
  { value: 90, label: '1m 30s' },
  { value: 120, label: '2 min' },
  { value: 150, label: '2m 30s' },
  { value: 180, label: '3 min' },
  { value: 210, label: '3m 30s' },
  { value: 240, label: '4 min' },
  { value: 270, label: '4m 30s' },
  { value: 300, label: '5 min' },
  { value: 330, label: '5m 30s' },
  { value: 360, label: '6 min' },
];

export function formatRest(seconds: number | null | undefined): string {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return s === 0 ? `${m}m` : `${m}m${s}s`;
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
