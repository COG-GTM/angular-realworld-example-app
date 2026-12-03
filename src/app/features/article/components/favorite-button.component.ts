import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgClass } from '@angular/common';
import { ArticlesService } from '../services/articles.service';
import { UserService } from '../../../core/auth/services/user.service';
import { Article } from '../models/article.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-favorite-button',
  template: `
    <button
      class="btn btn-sm"
      [ngClass]="{
        disabled: isSubmitting(),
        'btn-outline-primary': !article().favorited,
        'btn-primary': article().favorited,
      }"
      (click)="toggleFavorite()"
    >
      <i class="ion-heart"></i> <ng-content />
    </button>
  `,
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoriteButtonComponent {
  private readonly articleService = inject(ArticlesService);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  readonly article = input.required<Article>();
  readonly toggle = output<boolean>();
  readonly isSubmitting = signal(false);

  toggleFavorite(): void {
    if (!this.userService.authenticated()) {
      void this.router.navigate(['/register']);
      return;
    }

    const { slug, favorited } = this.article();
    this.isSubmitting.set(true);

    const request: Observable<unknown> = favorited
      ? this.articleService.unfavorite(slug)
      : this.articleService.favorite(slug);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toggle.emit(!favorited);
      },
      error: () => {
        this.isSubmitting.set(false);
      },
    });
  }
}
