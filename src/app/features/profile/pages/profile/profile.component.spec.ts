import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ProfileComponent } from './profile.component';
import ProfileArticlesComponent from '../../components/profile-articles.component';
import ProfileFavoritesComponent from '../../components/profile-favorites.component';
import { ProfileService } from '../../services/profile.service';
import { ArticlesService } from '../../../article/services/articles.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { User } from '../../../../core/auth/user.model';
import { mockProfile, mockUser } from '../../../../../testing/fixtures';

describe('Profile pages', () => {
  let harness: RouterTestingHarness;
  let currentUser: BehaviorSubject<User | null>;
  let profileService: { get: ReturnType<typeof vi.fn> };
  let query: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    currentUser = new BehaviorSubject<User | null>(null);
    profileService = { get: vi.fn(() => of(mockProfile)) };
    query = vi.fn(() => of({ articles: [], articlesCount: 0 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'profile', loadChildren: () => import('../../profile.routes') }]),
        { provide: ProfileService, useValue: profileService },
        { provide: ArticlesService, useValue: { query } },
        { provide: UserService, useValue: { currentUser, isAuthenticated: of(true) } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  describe('ProfileComponent', () => {
    it("shows another user's profile with a follow button", async () => {
      await harness.navigateByUrl('/profile/jake');
      const component = harness.fixture.debugElement.query(By.directive(ProfileComponent))
        .componentInstance as ProfileComponent;
      const el: HTMLElement = harness.fixture.nativeElement;

      expect(profileService.get).toHaveBeenCalledWith('jake');
      expect(component.profile()).toEqual(mockProfile);
      expect(component.isUser()).toBe(false);
      expect(el.querySelector('h4')?.textContent).toBe('jake');
      expect(el.querySelector('app-follow-button')).not.toBeNull();
    });

    it("shows an edit link on the current user's own profile and handles follow toggles", async () => {
      currentUser.next(mockUser);
      await harness.navigateByUrl('/profile/jake');
      const component = harness.fixture.debugElement.query(By.directive(ProfileComponent))
        .componentInstance as ProfileComponent;

      expect(component.isUser()).toBe(true);
      expect(harness.fixture.nativeElement.querySelector('a[href="/settings"]')).not.toBeNull();

      component.onToggleFollowing({ ...mockProfile, following: true });
      expect(component.profile()?.following).toBe(true);
    });

    it.each([
      [{ errors: { profile: ['not found'] } }, { profile: ['not found'] }],
      [{}, { error: ['Failed to load profile'] }],
    ])('shows load errors (%o)', async (error, expected) => {
      profileService.get.mockReturnValue(throwError(() => error));
      await harness.navigateByUrl('/profile/missing');
      const component = harness.fixture.debugElement.query(By.directive(ProfileComponent))
        .componentInstance as ProfileComponent;

      expect(component.errors()).toEqual(expected);
      expect(component.profile()).toBeNull();
    });
  });

  it("ProfileArticlesComponent lists the user's articles", async () => {
    await harness.navigateByUrl('/profile/jake');
    const component = harness.fixture.debugElement.query(By.directive(ProfileArticlesComponent))
      .componentInstance as ProfileArticlesComponent;

    expect(component.profile()).toEqual(mockProfile);
    expect(component.articlesConfig()).toMatchObject({ type: 'all', filters: { author: 'jake' } });
    expect(query).toHaveBeenCalledWith({ type: 'all', filters: { author: 'jake', limit: 10, offset: 0 } });
  });

  it("ProfileFavoritesComponent lists the user's favorited articles", async () => {
    await harness.navigateByUrl('/profile/jake/favorites');
    const component = harness.fixture.debugElement.query(By.directive(ProfileFavoritesComponent))
      .componentInstance as ProfileFavoritesComponent;

    expect(component.profile()).toEqual(mockProfile);
    expect(component.favoritesConfig()).toMatchObject({ type: 'all', filters: { favorited: 'jake' } });
    expect(query).toHaveBeenCalledWith({ type: 'all', filters: { favorited: 'jake', limit: 10, offset: 0 } });
  });
});
