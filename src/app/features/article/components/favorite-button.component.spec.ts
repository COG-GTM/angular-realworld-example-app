import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { FavoriteButtonComponent } from './favorite-button.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { mockArticle } from '../../../../testing/fixtures';

describe('FavoriteButtonComponent', () => {
  let fixture: ComponentFixture<FavoriteButtonComponent>;
  let component: FavoriteButtonComponent;
  let isAuthenticated: BehaviorSubject<boolean>;
  let articlesService: { favorite: ReturnType<typeof vi.fn>; unfavorite: ReturnType<typeof vi.fn> };
  let router: Router;
  let emitted: boolean[];

  beforeEach(() => {
    isAuthenticated = new BehaviorSubject(true);
    articlesService = {
      favorite: vi.fn(() => of({ ...mockArticle, favorited: true })),
      unfavorite: vi.fn(() => of({ ...mockArticle, favorited: false })),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: articlesService },
        { provide: UserService, useValue: { isAuthenticated } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(FavoriteButtonComponent);
    component = fixture.componentInstance;
    component.article = mockArticle;
    emitted = [];
    component.toggle.subscribe(value => emitted.push(value));
    fixture.detectChanges();
  });

  it('renders an outline button for an unfavorited article', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.classList).toContain('btn-outline-primary');
    expect(button.classList).not.toContain('btn-primary');
  });

  it('favorites an unfavorited article and emits true', () => {
    fixture.nativeElement.querySelector('button').click();

    expect(articlesService.favorite).toHaveBeenCalledWith(mockArticle.slug);
    expect(articlesService.unfavorite).not.toHaveBeenCalled();
    expect(emitted).toEqual([true]);
    expect(component.isSubmitting()).toBe(false);
  });

  it('unfavorites a favorited article and emits false', () => {
    component.article = { ...mockArticle, favorited: true };
    component.toggleFavorite();

    expect(articlesService.unfavorite).toHaveBeenCalledWith(mockArticle.slug);
    expect(emitted).toEqual([false]);
  });

  it('redirects unauthenticated users to /register', () => {
    isAuthenticated.next(false);
    component.toggleFavorite();

    expect(router.navigate).toHaveBeenCalledWith(['/register']);
    expect(articlesService.favorite).not.toHaveBeenCalled();
    expect(emitted).toEqual([]);
  });

  it('resets the submitting state on error without emitting', () => {
    articlesService.favorite.mockReturnValue(throwError(() => ({ status: 500 })));
    component.toggleFavorite();

    expect(component.isSubmitting()).toBe(false);
    expect(emitted).toEqual([]);
  });
});
