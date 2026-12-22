import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  Exercise, ExerciseHistoryEntry, ExerciseRequest, PersonalRecord, RecordType,
  Session, SessionRequest, SessionSummary, Workout, WorkoutRequest,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  // Exercícios
  exercises() { return this.http.get<Exercise[]>(`${this.base}/exercises`); }
  createExercise(body: ExerciseRequest) { return this.http.post<Exercise>(`${this.base}/exercises`, body); }
  updateExercise(id: number, body: ExerciseRequest) { return this.http.put<Exercise>(`${this.base}/exercises/${id}`, body); }
  deleteExercise(id: number) { return this.http.delete<void>(`${this.base}/exercises/${id}`); }
  exerciseHistory(id: number) { return this.http.get<ExerciseHistoryEntry[]>(`${this.base}/exercises/${id}/history`); }

  // Treinos modelo
  workouts() { return this.http.get<Workout[]>(`${this.base}/workouts`); }
  workout(id: number) { return this.http.get<Workout>(`${this.base}/workouts/${id}`); }
  createWorkout(body: WorkoutRequest) { return this.http.post<Workout>(`${this.base}/workouts`, body); }
  updateWorkout(id: number, body: WorkoutRequest) { return this.http.put<Workout>(`${this.base}/workouts/${id}`, body); }
  deleteWorkout(id: number) { return this.http.delete<void>(`${this.base}/workouts/${id}`); }

  // Sessões
  sessions() { return this.http.get<SessionSummary[]>(`${this.base}/sessions`); }
  session(id: number) { return this.http.get<Session>(`${this.base}/sessions/${id}`); }
  createSession(body: SessionRequest) { return this.http.post<Session>(`${this.base}/sessions`, body); }
  deleteSession(id: number) { return this.http.delete<void>(`${this.base}/sessions/${id}`); }

  // PRs
  records(exerciseId?: number | null, type?: RecordType | null) {
    let params = new HttpParams();
    if (exerciseId) params = params.set('exerciseId', exerciseId);
    if (type) params = params.set('type', type);
    return this.http.get<PersonalRecord[]>(`${this.base}/records`, { params });
  }
}

/** Extrai uma mensagem amigável de um erro HTTP (ProblemDetail do Spring). */
export function errorMessage(err: any, fallback = 'Algo deu errado. Tente novamente.'): string {
  const body = err?.error;
  if (body?.errors) return Object.values(body.errors).join(' • ');
  if (body?.detail) return body.detail;
  if (err?.status === 0) return 'Não foi possível conectar ao servidor.';
  return fallback;
}
