import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import AuthComponent from './auth.component';
import { UserService } from './services/user.service';
import { mockUser } from '../../../testing/fixtures';

describe('AuthComponent', () => {
  let harness: RouterTestingHarness;
  let userService: { login: ReturnType<typeof vi.fn>; register: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    userService = {
      login: vi.fn(() => of({ user: mockUser })),
      register: vi.fn(() => of({ user: mockUser })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: AuthComponent },
          { path: 'register', component: AuthComponent },
        ]),
        { provide: UserService, useValue: userService },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  describe('login', () => {
    let component: AuthComponent;

    beforeEach(async () => {
      component = await harness.navigateByUrl('/login', AuthComponent);
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
    });

    it('renders the sign-in form without a username field', () => {
      expect(component.title).toBe('Sign in');
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Sign in');
      expect(component.authForm.contains('username')).toBe(false);
    });

    it('logs in and navigates home on success', () => {
      component.authForm.setValue({ email: 'jake@example.com', password: 'secret' });
      component.submitForm();

      expect(userService.login).toHaveBeenCalledWith({ email: 'jake@example.com', password: 'secret' });
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('shows errors and re-enables the form on failure', () => {
      const errors = { errors: { 'email or password': 'is invalid' } };
      userService.login.mockReturnValue(throwError(() => errors));

      component.submitForm();
      harness.detectChanges();

      expect(component.errors()).toEqual(errors);
      expect(component.isSubmitting()).toBe(false);
      expect(harness.routeNativeElement?.textContent).toContain('email or password is invalid');
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('adds a username field and registers the user', async () => {
      const component = await harness.navigateByUrl('/register', AuthComponent);
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      expect(component.title).toBe('Sign up');
      expect(component.authForm.contains('username')).toBe(true);

      component.authForm.setValue({ email: 'jake@example.com', password: 'secret', username: 'jake' });
      component.submitForm();

      expect(userService.register).toHaveBeenCalledWith({
        email: 'jake@example.com',
        password: 'secret',
        username: 'jake',
      });
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });
  });
});
