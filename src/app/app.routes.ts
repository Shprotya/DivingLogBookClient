import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
    {
        path: 'login',
        title: 'Log in',
        loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
    },
    {
        path: 'register',
        title: 'Register',
        loadComponent: () => import('./features/auth/pages/register/register').then((m) => m.Register),
    },
    {
        path: 'sites',
        title: 'Dive sites',
        loadComponent: () => import('./features/sites/pages/site-list/site-list').then((m) => m.SiteList),
    },
    {
        path: 'sites/new',
        canActivate: [authGuard],
        title: 'Add a site',
        loadComponent: () => import('./features/sites/pages/site-form/site-form').then((m) => m.SiteForm),
    },
    {
        path: 'sites/:id',
        title: 'Site details',
        loadComponent: () => import('./features/sites/pages/site-details/site-details').then((m) => m.SiteDetails),
    },
    {
        path: 'sites/:id/edit',
        canActivate: [authGuard],
        title: 'Edit site',
        loadComponent: () => import('./features/sites/pages/site-form/site-form').then((m) => m.SiteForm),
    },
    // Sites are public, so everyone starts there
    { path: '', redirectTo: 'sites', pathMatch: 'full' },
    {
        path: 'dives',
        canActivate: [authGuard],
        title: 'Dive log',
        loadComponent: () => import('./features/dives/pages/dive-list/dive-list').then((m) => m.DiveList),
    },
        {
        path: 'dives/new',
        canActivate: [authGuard],
        title: 'Log a dive',
        loadComponent: () => import('./features/dives/pages/dive-form/dive-form').then((m) => m.DiveForm),
    },
    {
        path: 'dives/:id',
        canActivate: [authGuard],
        title: 'Dive details',
        loadComponent: () => import('./features/dives/pages/dive-details/dive-details').then((m) => m.DiveDetails),
    },
    {
        path: 'dives/:id/edit',
        canActivate: [authGuard],
        title: 'Edit dive',
        loadComponent: () => import('./features/dives/pages/dive-form/dive-form').then((m) => m.DiveForm),
    },
    { path: '**', redirectTo: 'sites' },
];