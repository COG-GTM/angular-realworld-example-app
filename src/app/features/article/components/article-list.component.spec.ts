import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ArticleListComponent } from './article-list.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { LoadingState } from '../../../core/models/loading-state.model';
import { mockArticle } from '../../../../testing/fixtures';

describe('ArticleListComponent', () => {
  let fixture: ComponentFixture<ArticleListComponent>;
  let component: ArticleListComponent;
  let query: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    query = vi.fn(() => of({ articles: [mockArticle], articlesCount: 25 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: { query } },
        { provide: UserService, useValue: { isAuthenticated: of(false) } },
      ],
    });
    fixture = TestBed.createComponent(ArticleListComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('limit', 10);
  });

  it('queries articles with limit/offset and builds pagination', () => {
    fixture.componentRef.setInput('config', { type: 'all', filters: {} });
    fixture.detectChanges();

    expect(query).toHaveBeenCalledWith({ type: 'all', filters: { limit: 10, offset: 0 } });
    expect(component.loading()).toBe(LoadingState.LOADED);
    expect(component.totalPages()).toEqual([1, 2, 3]);
    expect(fixture.nativeElement.querySelectorAll('app-article-preview').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.page-item.active').textContent.trim()).toBe('1');
  });

  it('starts on the provided page', () => {
    fixture.componentRef.setInput('config', { type: 'all', filters: {} });
    fixture.componentRef.setInput('currentPage', 3);
    fixture.detectChanges();

    expect(component.page()).toBe(3);
    expect(query).toHaveBeenLastCalledWith({ type: 'all', filters: { limit: 10, offset: 20 } });
  });

  it('re-queries when only the page input changes', () => {
    fixture.componentRef.setInput('config', { type: 'all', filters: {} });
    fixture.detectChanges();
    fixture.componentRef.setInput('currentPage', 2);
    fixture.detectChanges();

    expect(query).toHaveBeenCalledTimes(2);
    expect(component.page()).toBe(2);
  });

  it('changes page on click and emits pageChange', () => {
    fixture.componentRef.setInput('config', { type: 'all', filters: {} });
    fixture.detectChanges();
    const pages: number[] = [];
    component.pageChange.subscribe(p => pages.push(p));

    fixture.nativeElement.querySelectorAll('.page-link')[1].click();

    expect(pages).toEqual([2]);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenLastCalledWith({ type: 'all', filters: { limit: 10, offset: 10 } });

    component.setPageTo(2);
    expect(pages).toEqual([2]);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('does not query before a config is provided', () => {
    fixture.detectChanges();
    expect(query).not.toHaveBeenCalled();
    expect(component.loading()).toBe(LoadingState.NOT_LOADED);
  });

  it.each([
    [false, 'No articles are here... yet.'],
    [true, 'Your feed is empty.'],
  ])('shows the empty message (following feed: %s)', (isFollowingFeed, message) => {
    query.mockReturnValue(of({ articles: [], articlesCount: 0 }));
    fixture.componentRef.setInput('isFollowingFeed', isFollowingFeed);
    fixture.componentRef.setInput('config', { type: 'feed', filters: {} });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-feed-message').textContent).toContain(message);
  });
});
