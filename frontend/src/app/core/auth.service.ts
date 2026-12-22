import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ActiveWorkoutService } from './active-workout.service';
import { TokenResponse, UserResponse } from './models';
import { RestTimerService } from './rest-timer.service';

const TOKEN_KEY = 'gym.token';
const USER_KEY = 'gym.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private activeWorkout = inject(ActiveWorkoutService);
  private restTimer = inject(RestTimerService);
  private base = environment.apiUrl;

  private _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<UserResponse | null>(JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'));
  readonly isLoggedIn = computed(() => !!this._token());

  get token() { return this._token(); }

  register(name: string, email: string, password: string) {
    return this.http.post<UserResponse>(`${this.base}/auth/register`, { name, email, password });
  }

  login(email: string, password: string): Observable<UserResponse> {
    return this.http.post<TokenResponse>(`${this.base}/auth/login`, { email, password }).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.token);
        this._token.set(res.token);
      }),
      switchMap(() => this.http.get<UserResponse>(`${this.base}/users/me`)),
      tap((user) => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this.user.set(user);
      }),
    );
  }

  logout() {
    this.restTimer.stop();
    this.activeWorkout.clear();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._token.set(null);
    this.user.set(null);
    this.router.navigate(['/login']);
  }
}
