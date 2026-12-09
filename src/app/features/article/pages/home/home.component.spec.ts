import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import HomeComponent from './home.component';
import { ArticlesService } from '../../services/articles.service';
import { TagsService } from '../../services/tags.service';
import { UserService } from '../../../../core/auth/services/user.service';

describe('HomeComponent', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let isAuthenticated: BehaviorSubject<boolean>;
  let query: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    isAuthenticated = new BehaviorSubject(false);
    query = vi.fn(() => of({ articles: [], articlesCount: 0 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: HomeComponent },
          { path: 'tag/:tag', component: HomeComponent },
        ]),
        { provide: ArticlesService, useValue: { query } },
        { provide: TagsService, useValue: { getAll: () => of(['angular', 'rxjs']) } },
        { provide: UserService, useValue: { isAuthenticated } },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it('shows the global feed and popular tags for anonymous users', async () => {
    const component = await harness.navigateByUrl('/', HomeComponent);
    const el = harness.routeNativeElement!;

    expect(component.listConfig()).toMatchObject({ type: 'all' });
    expect(component.listConfig().filters.tag).toBeUndefined();
    expect(component.currentPage()).toBe(1);
    expect(component.isFollowingFeed()).toBe(false);
    expect(component.tagsLoaded()).toBe(true);
    expect(el.querySelector('.banner')).not.toBeNull();
    expect(el.textContent).not.toContain('Your Feed');
    // rxLet renders through rx-angular's own scheduler.
    await vi.waitFor(() =>
      expect(Array.from(el.querySelectorAll('.tag-list .tag-pill')).map(t => t.textContent?.trim())).toEqual([
        'angular',
        'rxjs',
      ]),
    );
    expect(query).toHaveBeenCalledWith({ type: 'all', filters: { limit: 10, offset: 0 } });
  });

  it('filters by tag from the route', async () => {
    const component = await harness.navigateByUrl('/tag/angular', HomeComponent);
    expect(component.listConfig()).toMatchObject({ type: 'all', filters: { tag: 'angular' } });
    expect(query).toHaveBeenLastCalledWith(
      expect.objectContaining({ filters: expect.objectContaining({ tag: 'angular' }) }),
    );
  });

  it('shows the following feed for authenticated users', async () => {
    isAuthenticated.next(true);
    const component = await harness.navigateByUrl('/?feed=following&page=3', HomeComponent);

    expect(component.listConfig().type).toBe('feed');
    expect(query).toHaveBeenLastCalledWith({ type: 'feed', filters: { limit: 10, offset: 20 } });
    expect(component.isFollowingFeed()).toBe(true);
    expect(component.currentPage()).toBe(3);
    expect(harness.routeNativeElement?.textContent).toContain('Your Feed');
  });

  it('redirects anonymous users requesting the following feed to /login', async () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await harness.navigateByUrl('/?feed=following', HomeComponent);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('updates query params on page change, preserving the feed', async () => {
    isAuthenticated.next(true);
    const component = await harness.navigateByUrl('/?feed=following', HomeComponent);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.onPageChange(2);
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { feed: 'following', page: 2 } }),
    );

    component.onPageChange(1);
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: { feed: 'following' } }));
  });

  it('omits the page param for page 1 on the global feed', async () => {
    const component = await harness.navigateByUrl('/', HomeComponent);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.onPageChange(1);
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ queryParams: {} }));
  });
});
