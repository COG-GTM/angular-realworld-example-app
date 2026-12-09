import { describe, it, expect, beforeEach } from 'vitest';
import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Route, Router, UrlTree } from '@angular/router';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';
import { routes } from './app.routes';
import { UserService } from './core/auth/services/user.service';

const findRoute = (path: string): Route => {
  const [parent, child] = path.split('/');
  const route = routes.find(r => r.path === parent || r.path === path)!;
  return child !== undefined && route.children ? route.children.find(c => c.path === child)! : route;
};

describe('app routes', () => {
  let isAuthenticated: BehaviorSubject<boolean>;

  beforeEach(() => {
    isAuthenticated = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: UserService, useValue: { isAuthenticated } }],
    });
  });

  const runGuard = (route: Route) =>
    firstValueFrom(
      runInInjectionContext(TestBed.inject(EnvironmentInjector), () =>
        (route.canActivate![0] as () => Observable<boolean | UrlTree>)(),
      ),
    );

  it.each(['login', 'register'])('allows /%s only for anonymous users', async path => {
    expect(await runGuard(findRoute(path))).toBe(true);
    isAuthenticated.next(true);
    expect(await runGuard(findRoute(path))).toBe(false);
  });

  it.each(['settings', 'editor/', 'editor/:slug'])('redirects anonymous users from /%s to /login', async path => {
    const result = await runGuard(findRoute(path));
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');

    isAuthenticated.next(true);
    expect(await runGuard(findRoute(path))).toBe(true);
  });

  it.each(['', 'tag/:tag', 'login', 'settings', 'editor/', 'editor/:slug', 'article/:slug'])(
    'lazy loads a component for "%s"',
    async path => {
      const loaded = (await findRoute(path).loadComponent!()) as { default: unknown };
      expect(loaded.default).toEqual(expect.any(Function));
    },
  );

  it('lazy loads the profile child routes', async () => {
    const loaded = (await findRoute('profile').loadChildren!()) as { default: Route[] };
    expect(loaded.default[0].children![0].path).toBe(':username');
  });
});
