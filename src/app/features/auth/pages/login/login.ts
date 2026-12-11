import { Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { AuthCustomService } from '../../../../core/auth/auth-custom.service';
import { LoginUserDto } from '../../../../core/models/user';

@Component({
    selector: 'app-login',
    imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressBarModule, MatIconModule],
    templateUrl: './login.html',
    styleUrl: './login.scss',
})
export class Login {
    private fb = inject(NonNullableFormBuilder);
    private authService = inject(AuthCustomService);
    private router = inject(Router);

    // Filled from ?returnUrl=... in the URL (withComponentInputBinding also binds query params).
    // The guard adds it, so after logging in the user goes back to the page they wanted.
    readonly returnUrl = input<string>();

    // Explains WHY they are on the login page when the guard sent them here
    readonly reason = computed(() => {
        const url = this.returnUrl();
        if (!url) return null;
        return url.startsWith('/dives')
            ? 'Your dive log is private. Log in to see and log your dives.'
            : 'Please log in to continue.';
    });

    readonly submitting = signal(false);
    // true = dots, false = the password is shown as plain text
    readonly hidePassword = signal(true);
    readonly loginError = signal<string | null>(null);

    // Same rules as the API's loginSchema: a valid email, and any non-empty password
    readonly loginForm = this.fb.group({
        email: ['', [Validators.required, Validators.email]],
        password: ['', Validators.required],
    });

    onSubmit(): void {
        if (this.loginForm.invalid) return;

        const { email, password } = this.loginForm.getRawValue();
        const userCredentials: LoginUserDto = { email, password };

        this.submitting.set(true);
        this.loginError.set(null);

        this.authService
            .login(userCredentials)
            // finalize runs when the request finishes, success or error
            .pipe(finalize(() => this.submitting.set(false)))
            .subscribe({
                next: () => this.router.navigateByUrl(this.safeReturnUrl()),
                // The API sends the same 401 for a wrong email or a wrong password
                error: () => this.loginError.set('Incorrect email or password'),
            });
    }

    // Only go back to a page inside this app (it must start with "/", but not "//")
    private safeReturnUrl(): string {
        const url = this.returnUrl();
        return url && url.startsWith('/') && !url.startsWith('//') ? url : '/';
    }
}
