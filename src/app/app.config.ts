import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { routes } from './app.routes';
import { errorInterceptor } from './core/error.interceptor';
import { authInterceptor } from './core/auth.interceptor';
import { AuthCustomService } from './core/auth/auth-custom.service';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        // Order matters. A request goes through them left to right, the response comes back
        // right to left. So authInterceptor sees the raw 401 (with err.status) first and can
        // refresh + retry, BEFORE errorInterceptor turns errors into ApiError.
        provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
        provideRouter(routes, withComponentInputBinding()),
        // Runs once on startup (and after F5), before routing starts.
        // The access token was only in memory, so it's gone after a reload: ask for a new one
        // with the refresh cookie. If there's no cookie (not logged in), carry on logged out.
        provideAppInitializer(() => {
            const auth = inject(AuthCustomService);
            return auth.refresh().pipe(catchError(() => of(null)));
        }),
    ],
};
