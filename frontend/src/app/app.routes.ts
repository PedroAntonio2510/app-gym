import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { Shell } from './layout/shell';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/login').then((m) => m.LoginPage) },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/register').then((m) => m.RegisterPage) },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./pages/home/home').then((m) => m.HomePage) },
      { path: 'exercises', loadComponent: () => import('./pages/exercises/exercises').then((m) => m.ExercisesPage) },
      { path: 'exercises/:id', loadComponent: () => import('./pages/exercises/exercise-history').then((m) => m.ExerciseHistoryPage) },
      { path: 'workouts', loadComponent: () => import('./pages/workouts/workouts').then((m) => m.WorkoutsPage) },
      { path: 'workouts/new', loadComponent: () => import('./pages/workouts/workout-form').then((m) => m.WorkoutFormPage) },
      { path: 'workouts/:id', loadComponent: () => import('./pages/workouts/workout-form').then((m) => m.WorkoutFormPage) },
      { path: 'sessions', loadComponent: () => import('./pages/sessions/sessions').then((m) => m.SessionsPage) },
      { path: 'sessions/new', loadComponent: () => import('./pages/sessions/session-form').then((m) => m.SessionFormPage) },
      { path: 'sessions/:id', loadComponent: () => import('./pages/sessions/session-detail').then((m) => m.SessionDetailPage) },
      { path: 'records', loadComponent: () => import('./pages/records/records').then((m) => m.RecordsPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
