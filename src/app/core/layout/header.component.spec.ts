import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { HeaderComponent } from './header.component';
import { AuthState, UserService } from '../auth/services/user.service';
import { User } from '../auth/user.model';
import { mockUser } from '../../../testing/fixtures';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let authState: BehaviorSubject<AuthState>;
  let currentUser: BehaviorSubject<User | null>;

  beforeEach(() => {
    authState = new BehaviorSubject<AuthState>('loading');
    currentUser = new BehaviorSubject<User | null>(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: UserService, useValue: { authState, currentUser } }],
    });
    fixture = TestBed.createComponent(HeaderComponent);
  });

  const navText = () => fixture.nativeElement.querySelector('.navbar-nav')?.textContent.replace(/\s+/g, ' ').trim();

  it('shows a loading indicator while auth is loading', () => {
    fixture.detectChanges();
    expect(navText()).toBe('Home Loading...');
  });

  it('shows sign in / sign up links when unauthenticated', () => {
    authState.next('unauthenticated');
    fixture.detectChanges();
    expect(navText()).toBe('Home Sign in Sign up');
  });

  it('shows the user menu when authenticated', () => {
    authState.next('authenticated');
    currentUser.next(mockUser);
    fixture.detectChanges();

    expect(navText()).toBe('Home New Article Settings jake');
    const profileLink: HTMLAnchorElement = fixture.nativeElement.querySelector('a[href="/profile/jake"]');
    expect(profileLink.querySelector('img')?.getAttribute('src')).toBe('/assets/default-avatar.svg');
  });

  it('shows a connecting indicator when auth is unavailable', () => {
    authState.next('unavailable');
    fixture.detectChanges();
    expect(navText()).toBe('Home New Article Settings Connecting...');
  });
});
