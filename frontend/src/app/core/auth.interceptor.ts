import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { I18nService } from './i18n/i18n.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const i18n = inject(I18nService);
  const token = auth.token;
  const isAuthCall = req.url.includes('/auth/');

  const headers: Record<string, string> = { 'Accept-Language': i18n.lang() };
  if (token && !isAuthCall) headers['Authorization'] = `Bearer ${token}`;

  const request = req.clone({ setHeaders: headers });

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isAuthCall) auth.logout();
      return throwError(() => err);
    }),
  );
};
