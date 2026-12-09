import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArticleMetaComponent } from './article-meta.component';
import { mockArticle } from '../../../../testing/fixtures';

describe('ArticleMetaComponent', () => {
  let fixture: ComponentFixture<ArticleMetaComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(ArticleMetaComponent);
  });

  it('renders the author, avatar and formatted date', () => {
    fixture.componentInstance.article = mockArticle;
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.author')?.textContent?.trim()).toBe('jake');
    expect(el.querySelector('.author')?.getAttribute('href')).toBe('/profile/jake');
    expect(el.querySelector('img')?.getAttribute('src')).toBe(mockArticle.author.image);
    expect(el.querySelector('.date')?.textContent?.trim()).toBe(
      new Date(mockArticle.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    );
  });

  it('falls back to the default avatar when the author has no image', () => {
    fixture.componentInstance.article = { ...mockArticle, author: { ...mockArticle.author, image: null } };
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('/assets/default-avatar.svg');
  });
});
