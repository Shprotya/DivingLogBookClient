import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthCustomService } from '../../../../core/auth/auth-custom.service';
import { ApiError } from '../../../../core/api-error';
import { RegisterUserDto } from '../../../../core/models/user';
import { notBlank } from '../../../../shared/validators/not-blank.validator';
import { applyServerErrors } from '../../../../shared/form-errors';

@Component({
    selector: 'app-register',
    imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressBarModule, MatIconModule],
    templateUrl: './register.html',
    styleUrl: '../login/login.scss',
})
export class Register {
    private fb = inject(NonNullableFormBuilder);
    private authService = inject(AuthCustomService);
    private router = inject(Router);
    private snackBar = inject(MatSnackBar);

    readonly submitting = signal(false);
    // true = dots, false = the password is shown as plain text
    readonly hidePassword = signal(true);
    readonly registerError = signal<string | null>(null);

    // Same rules as the API's registerSchema, so the server should never have to reject it
    readonly registerForm = this.fb.group({
        name: ['', [Validators.required, Validators.maxLength(100), notBlank]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
    });

    onSubmit(): void {
        if (this.registerForm.invalid) return;

        const user: RegisterUserDto = this.registerForm.getRawValue();

        this.submitting.set(true);
        this.registerError.set(null);

        this.authService
            .register(user)
            // When the account has been created, log in with the same details.
            // switchMap: "when this request finishes, start this next one"
            .pipe(
                switchMap(() => this.authService.login({ email: user.email, password: user.password })),
                finalize(() => this.submitting.set(false)),
            )
            .subscribe({
                next: () => {
                    this.snackBar.open(`Welcome, ${user.name}!`, 'Close', { duration: 5000 });
                    this.router.navigateByUrl('/');
                },
                error: (err: Error) => {
                    // 409 (email already used) carries the server's message;
                    // a 400 puts each message under its field
                    if (err instanceof ApiError) applyServerErrors(this.registerForm, err);
                    this.registerError.set(err.message);
                },
            });
    }
}
