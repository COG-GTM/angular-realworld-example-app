import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { ApplicationRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ArticlesService } from '../features/article/services/articles.service';
import { CommentsService } from '../features/article/services/comments.service';
import { TagsService } from '../features/article/services/tags.service';
import { ProfileService } from '../features/profile/services/profile.service';
import { ArticleListConfig } from '../features/article/models/article-list-config.model';

describe('httpResource service methods', () => {
  beforeAll(() => {
    getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
  });

  let httpMock: HttpTestingController;
  const inContext = <T>(fn: () => T): T => runInInjectionContext(TestBed.inject(Injector), fn);
  const stable = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('ArticlesService.queryResource builds feed/filter/pagination params and refetches on change', async () => {
    const config = signal<ArticleListConfig>({ type: 'all', filters: { tag: 'angular' } });
    const page = signal(2);
    const articles = inContext(() =>
      TestBed.inject(ArticlesService).queryResource(() => ({ config: config(), limit: 10, page: page() })),
    );

    TestBed.tick();
    httpMock
      .expectOne(r => r.url === '/articles' && r.params.get('tag') === 'angular' && r.params.get('offset') === '10')
      .flush({ articles: [], articlesCount: 15 });
    await stable();
    expect(articles.value()).toEqual({ articles: [], articlesCount: 15 });

    config.set({ type: 'feed', filters: {} });
    page.set(1);
    TestBed.tick();
    httpMock
      .expectOne(r => r.url === '/articles/feed' && r.params.get('offset') === '0')
      .flush({ articles: [], articlesCount: 0 });
  });

  it('ArticlesService.getResource unwraps the article and skips the request without a slug', async () => {
    const slug = signal<string | undefined>(undefined);
    const article = inContext(() => TestBed.inject(ArticlesService).getResource(slug));

    TestBed.tick();
    httpMock.expectNone(() => true);

    slug.set('hello');
    TestBed.tick();
    httpMock.expectOne('/articles/hello').flush({ article: { slug: 'hello' } });
    await stable();
    expect(article.value()).toEqual({ slug: 'hello' });
  });

  it('CommentsService, TagsService and ProfileService resources unwrap their payloads', async () => {
    const comments = inContext(() => TestBed.inject(CommentsService).getAllResource(() => 'hello'));
    const tags = inContext(() => TestBed.inject(TagsService).getAllResource());
    const profile = inContext(() => TestBed.inject(ProfileService).getResource(() => 'jake'));

    TestBed.tick();
    httpMock.expectOne('/articles/hello/comments').flush({ comments: [{ id: 1 }] });
    httpMock.expectOne('/tags').flush({ tags: ['a', 'b'] });
    httpMock.expectOne('/profiles/jake').flush({ profile: { username: 'jake' } });
    await stable();

    expect(comments.value()).toEqual([{ id: 1 }]);
    expect(tags.value()).toEqual(['a', 'b']);
    expect(profile.value()).toEqual({ username: 'jake' });
  });

  it('reports failed loads through error() without a readable value', async () => {
    const profile = inContext(() => TestBed.inject(ProfileService).getResource(() => 'ghost'));

    TestBed.tick();
    httpMock
      .expectOne('/profiles/ghost')
      .flush({ errors: { profile: ['not found'] } }, { status: 404, statusText: 'Not Found' });
    await stable();

    expect(profile.hasValue()).toBe(false);
    expect(profile.error()).toBeTruthy();
  });
});
