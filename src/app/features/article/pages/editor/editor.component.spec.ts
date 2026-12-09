import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import EditorComponent from './editor.component';
import { ArticlesService } from '../../services/articles.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { mockArticle, mockUser } from '../../../../../testing/fixtures';

describe('EditorComponent', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let articlesService: {
    get: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let userService: { getCurrentUser: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    articlesService = {
      get: vi.fn(() => of(mockArticle)),
      create: vi.fn(() => of({ ...mockArticle, slug: 'new-article' })),
      update: vi.fn(() => of(mockArticle)),
    };
    userService = { getCurrentUser: vi.fn(() => of({ user: mockUser })) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'editor', component: EditorComponent },
          { path: 'editor/:slug', component: EditorComponent },
        ]),
        { provide: ArticlesService, useValue: articlesService },
        { provide: UserService, useValue: userService },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  describe('new article', () => {
    let component: EditorComponent;

    beforeEach(async () => {
      component = await harness.navigateByUrl('/editor', EditorComponent);
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
    });

    it('starts with an empty form and does not load an article', () => {
      expect(articlesService.get).not.toHaveBeenCalled();
      expect(component.articleForm.value).toEqual({ title: '', description: '', body: '' });
      expect(component.tagList()).toEqual([]);
    });

    it('adds unique, non-blank tags and clears the input', () => {
      for (const tag of ['angular', '  ', 'angular', 'testing']) {
        component.tagField.setValue(tag);
        component.addTag();
      }
      harness.detectChanges();

      expect(component.tagList()).toEqual(['angular', 'testing']);
      expect(component.tagField.value).toBe('');
      expect(harness.routeNativeElement?.querySelectorAll('.tag-list .tag-pill').length).toBe(2);
    });

    it('removes a tag', () => {
      component.tagList.set(['a', 'b']);
      component.removeTag('a');
      expect(component.tagList()).toEqual(['b']);
    });

    it('creates the article (including a pending tag) and navigates to it', () => {
      component.articleForm.setValue({ title: 'T', description: 'D', body: 'B' });
      component.tagField.setValue('pending');
      component.submitForm();

      expect(articlesService.create).toHaveBeenCalledWith({
        title: 'T',
        description: 'D',
        body: 'B',
        tagList: ['pending'],
      });
      expect(router.navigate).toHaveBeenCalledWith(['/article/', 'new-article']);
    });

    it('shows errors when saving fails', () => {
      const errors = { errors: { title: "can't be blank" } };
      articlesService.create.mockReturnValue(throwError(() => errors));

      component.submitForm();
      harness.detectChanges();

      expect(component.errors()).toEqual(errors);
      expect(component.isSubmitting()).toBe(false);
      expect(harness.routeNativeElement?.textContent).toContain("title can't be blank");
    });
  });

  describe('existing article', () => {
    it("loads the author's own article into the form and updates it", async () => {
      const component = await harness.navigateByUrl(`/editor/${mockArticle.slug}`, EditorComponent);
      vi.spyOn(router, 'navigate').mockResolvedValue(true);

      expect(articlesService.get).toHaveBeenCalledWith(mockArticle.slug);
      expect(component.articleForm.value).toEqual({
        title: mockArticle.title,
        description: mockArticle.description,
        body: mockArticle.body,
      });
      expect(component.tagList()).toEqual(mockArticle.tagList);

      component.submitForm();
      expect(articlesService.update).toHaveBeenCalledWith(
        expect.objectContaining({ slug: mockArticle.slug, tagList: mockArticle.tagList }),
      );
      expect(router.navigate).toHaveBeenCalledWith(['/article/', mockArticle.slug]);
    });

    it("redirects home when editing someone else's article", async () => {
      userService.getCurrentUser.mockReturnValue(of({ user: { ...mockUser, username: 'other' } }));
      const navigate = vi.spyOn(router, 'navigate');

      const component = await harness.navigateByUrl(`/editor/${mockArticle.slug}`, EditorComponent);

      expect(navigate).toHaveBeenCalledWith(['/']);
      expect(component.tagList()).toEqual([]);
    });
  });
});
