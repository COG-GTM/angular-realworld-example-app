import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { FollowButtonComponent } from './follow-button.component';
import { ProfileService } from '../services/profile.service';
import { UserService } from '../../../core/auth/services/user.service';
import { Profile } from '../models/profile.model';
import { mockProfile } from '../../../../testing/fixtures';

describe('FollowButtonComponent', () => {
  let fixture: ComponentFixture<FollowButtonComponent>;
  let component: FollowButtonComponent;
  let isAuthenticated: BehaviorSubject<boolean>;
  let profileService: { follow: ReturnType<typeof vi.fn>; unfollow: ReturnType<typeof vi.fn> };
  let router: Router;
  let emitted: Profile[];

  beforeEach(() => {
    isAuthenticated = new BehaviorSubject(true);
    profileService = {
      follow: vi.fn(() => of({ ...mockProfile, following: true })),
      unfollow: vi.fn(() => of({ ...mockProfile, following: false })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProfileService, useValue: profileService },
        { provide: UserService, useValue: { isAuthenticated } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(FollowButtonComponent);
    component = fixture.componentInstance;
    component.profile = mockProfile;
    emitted = [];
    component.toggle.subscribe(value => emitted.push(value));
    fixture.detectChanges();
  });

  it('renders a follow label for a profile that is not followed', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Follow jake');
    expect(button.classList).toContain('btn-outline-secondary');
  });

  it('follows a profile and emits the updated profile', () => {
    fixture.nativeElement.querySelector('button').click();

    expect(profileService.follow).toHaveBeenCalledWith('jake');
    expect(emitted).toEqual([{ ...mockProfile, following: true }]);
    expect(component.isSubmitting()).toBe(false);
  });

  it('unfollows a followed profile', () => {
    component.profile = { ...mockProfile, following: true };
    component.toggleFollowing();

    expect(profileService.unfollow).toHaveBeenCalledWith('jake');
    expect(emitted).toEqual([{ ...mockProfile, following: false }]);
  });

  it('redirects unauthenticated users to /login', () => {
    isAuthenticated.next(false);
    component.toggleFollowing();

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(profileService.follow).not.toHaveBeenCalled();
  });

  it('resets the submitting state on error', () => {
    profileService.follow.mockReturnValue(throwError(() => ({ status: 500 })));
    component.toggleFollowing();

    expect(component.isSubmitting()).toBe(false);
    expect(emitted).toEqual([]);
  });
});
