import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ArticlePreviewComponent } from './article-preview.component';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { mockArticle } from '../../../../testing/fixtures';

describe('ArticlePreviewComponent', () => {
  let fixture: ComponentFixture<ArticlePreviewComponent>;
  let component: ArticlePreviewComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ArticlesService, useValue: {} },
        { provide: UserService, useValue: { isAuthenticated: of(true) } },
      ],
    });
    fixture = TestBed.createComponent(ArticlePreviewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('articleInput', mockArticle);
    fixture.detectChanges();
  });

  it('renders the article summary and tags', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toBe(mockArticle.title);
    expect(el.querySelector('p')?.textContent).toBe(mockArticle.description);
    expect(el.querySelector('.preview-link')?.getAttribute('href')).toBe(`/article/${mockArticle.slug}`);
    expect(Array.from(el.querySelectorAll('.tag-list li')).map(li => li.textContent?.trim())).toEqual(
      mockArticle.tagList,
    );
  });

  it('increments the favorites count when favorited', () => {
    component.toggleFavorite(true);
    expect(component.article()).toMatchObject({ favorited: true, favoritesCount: 4 });
  });

  it('decrements the favorites count when unfavorited', () => {
    component.toggleFavorite(false);
    expect(component.article()).toMatchObject({ favorited: false, favoritesCount: 2 });
  });
});
