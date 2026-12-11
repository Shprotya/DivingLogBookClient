import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthCustomService } from './auth/auth-custom.service';
import { environment } from '../../environments/environment';

// Returns a COPY of the request with "Authorization: Bearer <token>" added.
// Requests can't be changed, only cloned.
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
    return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// The auth routes must NOT trigger a refresh:
// a 401 from login just means a wrong password,
// and a 401 from refresh would send us round in a loop.
function isAuthPath(url: string): boolean {
    const authPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
    return authPaths.some((path) => url.startsWith(`${environment.apiUrl}${path}`));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthCustomService);

    // Never send our token to any other server
    if (!req.url.startsWith(environment.apiUrl)) {
        return next(req);
    }

    // Was the user logged in when this request was sent?
    const hadToken = authService.token !== null;

    return next(withToken(req, authService.token)).pipe(
        catchError((err) => {
            // Only try a refresh if we SENT a token and it was rejected (it expired).
            // With no token at all (a visitor who isn't logged in) a 401 just means
            // "this part is private": pass it on, so public pages still work.
            if (err.status === 401 && hadToken && !isAuthPath(req.url)) {
                // Get a new access token with the refresh cookie, then send the request again
                return authService.refresh().pipe(
                    catchError(() => {
                        // The refresh token has expired too, so the user has to log in again
                        authService.logout();
                        return throwError(() => err);
                    }),
                    switchMap((newToken) => next(withToken(req, newToken))),
                );
            }

            return throwError(() => err);
        }),
    );
};
