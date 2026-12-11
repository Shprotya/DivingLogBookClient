import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginUserDto, RegisterUserDto, User } from '../models/user';

// What login and refresh send back
interface AuthResponse {
    token: string;
}

// What the API puts inside the JWT payload
interface TokenPayload {
    sub: string;   // the user's _id
    email: string;
    name: string;
    iat: number;   // issued at (seconds since 1970)
    exp: number;   // expires at (seconds since 1970)
}

@Injectable({
    providedIn: 'root',
})
export class AuthCustomService {
    private readonly apiUrl = `${environment.apiUrl}/auth`;

    private http = inject(HttpClient);
    private router = inject(Router);

    // Private, writable state: only this service can change it.
    // The access token lives ONLY in memory (this signal), never in localStorage,
    // so injected JavaScript (XSS) can't read it from storage.
    private readonly _token = signal<string | null>(null);
    private readonly _currentUser = signal<User | null>(null);

    // Public, read-only state for components to use
    readonly currentUser = this._currentUser.asReadonly();
    // computed: always matches _token automatically
    readonly isAuthenticated = computed(() => this._token() !== null);

    private refreshTimer?: ReturnType<typeof setTimeout>;
    // The refresh request that is running now, if any, so we never send two at once
    private refreshInProgress$?: Observable<string>;

    // Read by the auth interceptor to add "Authorization: Bearer <token>"
    get token(): string | null {
        return this._token();
    }

    register(user: RegisterUserDto): Observable<User> {
        return this.http.post<User>(`${this.apiUrl}/register`, user);
    }

    // withCredentials: true tells the browser to ACCEPT the refreshToken cookie from the
    // API (a different origin) and to send it back later. Without it the cookie is ignored.
    login(userCredentials: LoginUserDto): Observable<void> {
        return this.http
            .post<AuthResponse>(`${this.apiUrl}/login`, userCredentials, { withCredentials: true })
            .pipe(
                tap((res) => this.setSession(res)),
                map(() => undefined),
            );
    }

    // Tell the API to delete the refresh token and clear the cookie.
    // We don't wait for the answer: the user is logged out here straight away.
    logout(): void {
        this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).subscribe({ error: () => {} });

        this.clearSession();
        this.router.navigate(['/login']);
    }

    // Swap the refresh-token cookie for a new access token.
    // Returns the new access token, so the interceptor can retry a failed request.
    refresh(): Observable<string> {
        if (!this.refreshInProgress$) {
            this.refreshInProgress$ = this.http
                .post<AuthResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
                .pipe(
                    tap((res) => this.setSession(res)),
                    map((res) => res.token),
                    // when it's finished (success or error), allow the next refresh
                    finalize(() => (this.refreshInProgress$ = undefined)),
                    // everyone who asks while it's running shares this ONE request
                    shareReplay(1),
                );
        }
        return this.refreshInProgress$;
    }

    // Reads the payload out of the JWT. It does NOT check the signature:
    // the API does that on every request. We only need the name and expiry time.
    private decodeToken(token: string): TokenPayload {
        // JWTs use base64url (- and _), atob needs normal base64 (+ and /)
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(base64)) as TokenPayload;
    }

    // Sets a timer to refresh 30 seconds before the access token expires
    private scheduleRefresh(payload: TokenPayload): void {
        const msLeft = payload.exp * 1000 - Date.now();
        const refreshIn = Math.max(msLeft - 30_000, 0);

        clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(() => {
            this.refresh().subscribe({ error: () => this.logout() });
        }, refreshIn);
    }

    // Saves the token and the user (read from the token), and starts the refresh timer
    private setSession(res: AuthResponse): void {
        this._token.set(res.token);
        const payload = this.decodeToken(res.token);
        this._currentUser.set({ _id: payload.sub, name: payload.name, email: payload.email });

        this.scheduleRefresh(payload);
    }

    // Forgets the token and user, and stops the timer
    private clearSession(): void {
        clearTimeout(this.refreshTimer);
        this._token.set(null);
        this._currentUser.set(null);
    }
}
