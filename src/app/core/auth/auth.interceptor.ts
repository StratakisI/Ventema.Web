import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isApiCall = req.url.startsWith(environment.apiBaseUrl);
  const isAuthEndpoint = req.url.includes('/auth/');

  let outbound = req;
  if (isApiCall) {
    const headers: Record<string, string> = {};
    if (auth.accessToken && !isAuthEndpoint) {
      headers['Authorization'] = `Bearer ${auth.accessToken}`;
    }

    outbound = req.clone({
      setHeaders: headers,
      withCredentials: true
    });
  }

  return next(outbound).pipe(
    catchError((err: unknown) => {
      if (
        err instanceof HttpErrorResponse &&
        err.status === 401 &&
        isApiCall &&
        !isAuthEndpoint
      ) {
        return auth.refresh().pipe(
          switchMap(refreshed => {
            const retried = req.clone({
              setHeaders: { Authorization: `Bearer ${refreshed.accessToken}` },
              withCredentials: true
            });
            return next(retried);
          }),
          catchError(refreshErr => {
            auth.clearSession();
            return throwError(() => refreshErr);
          })
        );
      }

      return throwError(() => err);
    })
  );
};
