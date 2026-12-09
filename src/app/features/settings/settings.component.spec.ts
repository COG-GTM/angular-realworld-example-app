import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import SettingsComponent from './settings.component';
import { UserService } from '../../core/auth/services/user.service';
import { mockUser } from '../../../testing/fixtures';

describe('SettingsComponent', () => {
  let fixture: ComponentFixture<SettingsComponent>;
  let component: SettingsComponent;
  let router: Router;
  let userService: {
    getCurrentUserSync: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    userService = {
      getCurrentUserSync: vi.fn(() => mockUser),
      logout: vi.fn(),
      update: vi.fn(() => of({ user: { ...mockUser, username: 'jake2' } })),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: UserService, useValue: userService }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(SettingsComponent);
    component = fixture.componentInstance;
  });

  it('pre-fills the form from the current user, defaulting null fields to empty strings', () => {
    fixture.detectChanges();
    expect(component.settingsForm.getRawValue()).toEqual({
      image: '',
      username: 'jake',
      bio: 'I work at statefarm',
      email: 'jake@example.com',
      password: '',
    });
  });

  it('leaves the form empty when no user is cached', () => {
    userService.getCurrentUserSync.mockReturnValue(null);
    fixture.detectChanges();
    expect(component.settingsForm.controls.username.value).toBe('');
  });

  it('logs out', () => {
    fixture.detectChanges();
    component.logout();
    expect(userService.logout).toHaveBeenCalled();
  });

  it('updates the user and navigates to their profile', () => {
    fixture.detectChanges();
    component.settingsForm.controls.password.setValue('new-password');
    component.submitForm();

    expect(userService.update).toHaveBeenCalledWith(expect.objectContaining({ password: 'new-password' }));
    expect(router.navigate).toHaveBeenCalledWith(['/profile/', 'jake2']);
  });

  it('displays errors when the update fails', () => {
    const errors = { errors: { username: 'has already been taken' } };
    userService.update.mockReturnValue(throwError(() => errors));
    fixture.detectChanges();

    component.submitForm();
    fixture.detectChanges();

    expect(component.errors()).toEqual(errors);
    expect(component.isSubmitting()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('username has already been taken');
  });
});
