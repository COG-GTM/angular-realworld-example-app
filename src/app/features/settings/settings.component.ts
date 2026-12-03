import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../../core/auth/services/user.service';
import { ListErrorsComponent } from '../../shared/components/list-errors.component';
import { Errors } from '../../core/models/errors.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

interface SettingsForm {
  image: FormControl<string>;
  username: FormControl<string>;
  bio: FormControl<string>;
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings.component.html',
  imports: [ListErrorsComponent, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SettingsComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly user = this.userService.user();
  readonly settingsForm = new FormGroup<SettingsForm>({
    image: new FormControl(this.user?.image ?? '', { nonNullable: true }),
    username: new FormControl(this.user?.username ?? '', { nonNullable: true }),
    bio: new FormControl(this.user?.bio ?? '', { nonNullable: true }),
    email: new FormControl(this.user?.email ?? '', { nonNullable: true }),
    password: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
  });
  readonly errors = signal<Errors | null>(null);
  readonly isSubmitting = signal(false);

  logout(): void {
    this.userService.logout();
  }

  submitForm() {
    this.isSubmitting.set(true);

    const { password, ...changes } = this.settingsForm.getRawValue();

    this.userService
      .update(password ? { ...changes, password } : changes)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ user }) => void this.router.navigate(['/profile/', user.username]),
        error: err => {
          this.errors.set(err);
          this.isSubmitting.set(false);
        },
      });
  }
}
