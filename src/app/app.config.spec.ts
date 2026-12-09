import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, EMPTY, defer, of } from 'rxjs';
import { appConfig, initAuth } from './app.config';
import { JwtService } from './core/auth/services/jwt.service';
import { AuthState, UserService } from './core/auth/services/user.service';
import { User } from './core/auth/user.model';
import { mockUser } from '../testing/fixtures';

describe('app.config', () => {
  let token: string | null;
  let authState: BehaviorSubject<AuthState>;
  let currentUser: BehaviorSubject<User | null>;
  let jwtService: JwtService;
  let userService: UserService;
  let getCurrentUser: ReturnType<typeof vi.fn>;
  let purgeAuth: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    token = null;
    authState = new BehaviorSubject<AuthState>('loading');
    currentUser = new BehaviorSubject<User | null>(null);
    getCurrentUser = vi.fn(() => of({ user: mockUser }));
    purgeAuth = vi.fn();
    jwtService = { getToken: () => token } as unknown as JwtService;
    userService = { authState, currentUser, getCurrentUser, purgeAuth } as unknown as UserService;
  });

  afterEach(() => delete window.__conduit_debug__);

  it('purges auth when there is no stored token', () => {
    const result = initAuth(jwtService, userService)();

    expect(result).toBe(EMPTY);
    expect(purgeAuth).toHaveBeenCalled();
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it('validates the stored token by loading the current user', () => {
    token = 'stored-token';
    const result = initAuth(jwtService, userService)();

    expect(getCurrentUser).toHaveBeenCalled();
    expect(result).toBe(getCurrentUser.mock.results[0].value);
    expect(purgeAuth).not.toHaveBeenCalled();
  });

  it('exposes live auth state on window.__conduit_debug__', () => {
    token = 'stored-token';
    initAuth(jwtService, userService)();
    const debug = window.__conduit_debug__!;

    expect(debug.getToken()).toBe('stored-token');
    expect(debug.getAuthState()).toBe('loading');
    expect(debug.getCurrentUser()).toBeNull();

    authState.next('authenticated');
    currentUser.next(mockUser);
    expect(debug.getAuthState()).toBe('authenticated');
    expect(debug.getCurrentUser()).toEqual(mockUser);
  });

  it.each([
    [null, 'purgeAuth'],
    ['stored-token', 'getCurrentUser'],
  ])('runs initAuth as an app initializer (token: %s)', async (storedToken, expectedCall) => {
    token = storedToken;
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: JwtService, useValue: jwtService },
        { provide: UserService, useValue: userService },
      ],
    });
    let validated = false;
    getCurrentUser.mockReturnValue(defer(() => ((validated = true), of({ user: mockUser }))));
    await TestBed.inject(ApplicationInitStatus).donePromise;

    expect({ purgeAuth, getCurrentUser }[expectedCall]).toHaveBeenCalledTimes(1);
    expect(validated).toBe(storedToken !== null);
    expect(window.__conduit_debug__).toBeDefined();
  });
});
