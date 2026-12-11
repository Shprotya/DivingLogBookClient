import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthCustomService } from './auth-custom.service';

// Runs BEFORE the router opens a protected page.
// true = let them in; a UrlTree = go there instead.
// This is for user experience only: the real protection is authenticateJWT on the API.
export const authGuard: CanActivateFn = (_route, state) => {
    const authService = inject(AuthCustomService);
    const router = inject(Router);

    if (authService.isAuthenticated()) {
        return true;
    }

    // state.url = the page they tried to open, so login can send them back there
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
