import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { ArticlesService } from '../services/articles.service';
import { ArticleListConfig } from '../models/article-list-config.model';
import { ArticlePreviewComponent } from './article-preview.component';
import { NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-article-list',
  template: `
    @if (articles.isLoading()) {
      <div class="article-preview">Loading articles...</div>
    }

    @if (articles.hasValue() && !articles.isLoading()) {
      @for (article of articles.value().articles; track article.slug) {
        <app-article-preview [articleInput]="article" />
      } @empty {
        <div class="article-preview empty-feed-message">
          @if (isFollowingFeed()) {
            Your feed is empty. Follow some users to see their articles here, or check out the
            <a routerLink="/">Global Feed</a>!
          } @else {
            No articles are here... yet.
          }
        </div>
      }

      <nav>
        <ul class="pagination">
          @for (pageNumber of totalPages(); track pageNumber) {
            <li class="page-item" [ngClass]="{ active: pageNumber === page() }">
              <button class="page-link" (click)="setPageTo(pageNumber)">
                {{ pageNumber }}
              </button>
            </li>
          }
        </ul>
      </nav>
    }
  `,
  imports: [ArticlePreviewComponent, NgClass, RouterLink],
  styles: `
    .page-link {
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleListComponent {
  readonly limit = input.required<number>();
  readonly config = input.required<ArticleListConfig>();
  readonly currentPage = input(1);
  readonly isFollowingFeed = input(false);
  readonly pageChange = output<number>();

  /** Follows `currentPage`, and resets to it whenever `config` changes. */
  readonly page = linkedSignal({
    source: () => ({ config: this.config(), currentPage: this.currentPage() }),
    computation: ({ currentPage }) => currentPage,
  });

  readonly articles = inject(ArticlesService).queryResource(() => ({
    config: this.config(),
    limit: this.limit(),
    page: this.page(),
  }));

  readonly totalPages = computed(() => {
    const count = this.articles.hasValue() ? this.articles.value().articlesCount : 0;
    return Array.from({ length: Math.ceil(count / this.limit()) }, (_, index) => index + 1);
  });

  setPageTo(pageNumber: number) {
    if (pageNumber !== this.page()) {
      this.page.set(pageNumber);
      this.pageChange.emit(pageNumber);
    }
  }
}
