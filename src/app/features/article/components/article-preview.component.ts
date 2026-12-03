import { ChangeDetectionStrategy, Component, input, linkedSignal } from '@angular/core';
import { Article } from '../models/article.model';
import { ArticleMetaComponent } from './article-meta.component';
import { RouterLink } from '@angular/router';

import { FavoriteButtonComponent } from './favorite-button.component';

@Component({
  selector: 'app-article-preview',
  template: `
    @let a = article();
    <div class="article-preview">
      <app-article-meta [article]="a">
        <app-favorite-button [article]="a" (toggle)="toggleFavorite($event)" class="pull-xs-right">
          {{ a.favoritesCount }}
        </app-favorite-button>
      </app-article-meta>

      <a [routerLink]="['/article', a.slug]" class="preview-link">
        <h1>{{ a.title }}</h1>
        <p>{{ a.description }}</p>
        <span>Read more...</span>
        <ul class="tag-list">
          @for (tag of a.tagList; track tag) {
            <li class="tag-default tag-pill tag-outline">
              {{ tag }}
            </li>
          }
        </ul>
      </a>
    </div>
  `,
  imports: [ArticleMetaComponent, FavoriteButtonComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticlePreviewComponent {
  readonly articleInput = input.required<Article>();
  readonly article = linkedSignal(() => this.articleInput());

  toggleFavorite(favorited: boolean): void {
    this.article.update(article => ({
      ...article,
      favorited,
      favoritesCount: favorited ? article.favoritesCount + 1 : article.favoritesCount - 1,
    }));
  }
}
