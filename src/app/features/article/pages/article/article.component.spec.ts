import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import ArticleComponent from './article.component';
import { ArticlesService } from '../../services/articles.service';
import { CommentsService } from '../../services/comments.service';
import { ProfileService } from '../../../profile/services/profile.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { User } from '../../../../core/auth/user.model';
import { mockArticle, mockComment, mockUser } from '../../../../../testing/fixtures';

describe('ArticleComponent', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let currentUser: BehaviorSubject<User | null>;
  let articlesService: { get: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn> };
  let commentsService: {
    getAll: ReturnType<typeof vi.fn>;
    add: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    currentUser = new BehaviorSubject<User | null>(null);
    articlesService = { get: vi.fn(() => of(mockArticle)), delete: vi.fn(() => of(undefined)) };
    commentsService = {
      getAll: vi.fn(() => of([mockComment])),
      add: vi.fn((_slug: string, body: string) => of({ ...mockComment, id: '2', body })),
      delete: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'article/:slug', component: ArticleComponent }]),
        { provide: ArticlesService, useValue: articlesService },
        { provide: CommentsService, useValue: commentsService },
        { provide: ProfileService, useValue: {} },
        { provide: UserService, useValue: { currentUser, isAuthenticated: of(true) } },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  const open = () => harness.navigateByUrl(`/article/${mockArticle.slug}`, ArticleComponent);

  it('loads and renders the article and its comments', async () => {
    const component = await open();
    const el = harness.routeNativeElement!;

    expect(articlesService.get).toHaveBeenCalledWith(mockArticle.slug);
    expect(commentsService.getAll).toHaveBeenCalledWith(mockArticle.slug);
    expect(component.canModify()).toBe(false);
    expect(el.querySelector('h1')?.textContent).toBe(mockArticle.title);
    expect(el.querySelectorAll('app-article-comment').length).toBe(1);
    expect(el.textContent).not.toContain('Delete Article');
  });

  it('lets the author edit and delete the article', async () => {
    currentUser.next(mockUser);
    const component = await open();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    expect(component.canModify()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Delete Article');

    component.deleteArticle();
    expect(component.isDeleting()).toBe(true);
    expect(articlesService.delete).toHaveBeenCalledWith(mockArticle.slug);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('shows an error when the article fails to load', async () => {
    articlesService.get.mockReturnValue(throwError(() => ({ errors: { article: ['not found'] } })));
    const component = await open();

    expect(component.errors()).toEqual({ article: ['not found'] });
    expect(component.article()).toBeNull();
  });

  it('falls back to a generic error message', async () => {
    articlesService.get.mockReturnValue(throwError(() => ({})));
    const component = await open();
    expect(component.errors()).toEqual({ error: ['Failed to load article'] });
  });

  it('updates favorite and follow state locally', async () => {
    const component = await open();

    component.onToggleFavorite(true);
    expect(component.article()).toMatchObject({ favorited: true, favoritesCount: 4 });
    component.onToggleFavorite(false);
    expect(component.article()).toMatchObject({ favorited: false, favoritesCount: 3 });

    component.toggleFollowing({ ...mockArticle.author, following: true });
    expect(component.article()?.author.following).toBe(true);
  });

  it('adds a comment to the top of the list and clears the input', async () => {
    const component = await open();
    component.commentControl.setValue('Great read');
    component.addComment();

    expect(commentsService.add).toHaveBeenCalledWith(mockArticle.slug, 'Great read');
    expect(component.comments().map(c => c.body)).toEqual(['Great read', mockComment.body]);
    expect(component.commentControl.value).toBe('');
    expect(component.isSubmitting()).toBe(false);
  });

  it('records comment errors', async () => {
    const errors = { errors: { body: "can't be blank" } };
    commentsService.add.mockReturnValue(throwError(() => errors));
    const component = await open();

    component.addComment();
    expect(component.commentFormErrors()).toEqual(errors);
    expect(component.isSubmitting()).toBe(false);
  });

  it('deletes a comment', async () => {
    const component = await open();
    component.deleteComment(component.comments()[0]);

    expect(commentsService.delete).toHaveBeenCalledWith(mockComment.id, mockArticle.slug);
    expect(component.comments()).toEqual([]);
  });

  it('records comment deletion errors', async () => {
    const errors = { errors: { comment: ['forbidden'] } };
    commentsService.delete.mockReturnValue(throwError(() => errors));
    const component = await open();

    component.deleteComment(component.comments()[0]);
    expect(component.deleteCommentErrors()).toEqual(errors);
    expect(component.comments().length).toBe(1);
  });

  it('ignores actions before the article has loaded', async () => {
    articlesService.get.mockReturnValue(throwError(() => ({})));
    const component = await open();

    component.onToggleFavorite(true);
    component.toggleFollowing(mockArticle.author);
    component.deleteArticle();
    component.addComment();
    component.deleteComment(mockComment);

    expect(component.article()).toBeNull();
    expect(articlesService.delete).not.toHaveBeenCalled();
    expect(commentsService.add).not.toHaveBeenCalled();
    expect(commentsService.delete).not.toHaveBeenCalled();
  });
});
