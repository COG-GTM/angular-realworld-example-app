import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  resource,
  SecurityContext,
  signal,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Article } from '../../models/article.model';
import { ArticlesService } from '../../services/articles.service';
import { CommentsService } from '../../services/comments.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { ArticleMetaComponent } from '../../components/article-meta.component';
import { NgClass } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { ListErrorsComponent } from '../../../../shared/components/list-errors.component';
import { ArticleCommentComponent } from '../../components/article-comment.component';
import { Comment } from '../../models/comment.model';
import { Errors } from '../../../../core/models/errors.model';
import { Profile } from '../../../profile/models/profile.model';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FavoriteButtonComponent } from '../../components/favorite-button.component';
import { FollowButtonComponent } from '../../../profile/components/follow-button.component';
import { DefaultImagePipe } from '../../../../shared/pipes/default-image.pipe';

@Component({
  selector: 'app-article-page',
  templateUrl: './article.component.html',
  imports: [
    ArticleMetaComponent,
    RouterLink,
    NgClass,
    FollowButtonComponent,
    FavoriteButtonComponent,
    ListErrorsComponent,
    FormsModule,
    ArticleCommentComponent,
    ReactiveFormsModule,
    DefaultImagePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class ArticleComponent {
  private readonly articleService = inject(ArticlesService);
  private readonly commentsService = inject(CommentsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);

  private readonly params = toSignal(inject(ActivatedRoute).params, { requireSync: true });
  private readonly slug = computed<string | undefined>(() => this.params()['slug']);
  private readonly articleResource = this.articleService.getResource(this.slug);
  private readonly commentsResource = this.commentsService.getAllResource(this.slug);

  readonly isAuthenticated = inject(UserService).authenticated;
  readonly currentUser = inject(UserService).user;
  readonly article = computed(() =>
    this.articleResource.hasValue() && this.commentsResource.hasValue() ? this.articleResource.value() : undefined,
  );
  readonly bodyHtml = resource({
    params: () => this.article()?.body,
    loader: async ({ params }) => {
      const { marked } = await import('marked');
      return this.sanitizer.sanitize(SecurityContext.HTML, await marked.parse(params)) ?? '';
    },
  });
  readonly comments = computed(() => (this.commentsResource.hasValue() ? this.commentsResource.value() : []));
  readonly canModify = computed(() => this.currentUser()?.username === this.article()?.author.username);
  readonly errors = computed<Errors | null>(() => {
    const error = this.articleResource.error() ?? this.commentsResource.error();
    if (!error) return null;
    return (error.cause as Partial<Errors> | undefined)?.errors
      ? (error.cause as Errors)
      : { errors: { error: 'Failed to load article' } };
  });

  readonly commentControl = new FormControl<string>('', { nonNullable: true });
  readonly commentFormErrors = signal<Errors | null>(null);
  readonly deleteCommentErrors = signal<Errors | null>(null);

  readonly isSubmitting = signal(false);
  readonly isDeleting = signal(false);

  onToggleFavorite(favorited: boolean): void {
    this.articleResource.update(article => {
      if (!article) return article;
      return {
        ...article,
        favorited,
        favoritesCount: favorited ? article.favoritesCount + 1 : article.favoritesCount - 1,
      };
    });
  }

  toggleFollowing(profile: Profile): void {
    this.articleResource.update(article => {
      if (!article) return article;
      return {
        ...article,
        author: { ...article.author, following: profile.following },
      };
    });
  }

  deleteArticle(): void {
    const article = this.article();
    if (!article) return;

    this.isDeleting.set(true);

    this.articleService
      .delete(article.slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.router.navigate(['/']);
      });
  }

  addComment() {
    const article = this.article();
    if (!article) return;

    this.isSubmitting.set(true);
    this.commentFormErrors.set(null);

    this.commentsService
      .add(article.slug, this.commentControl.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: comment => {
          this.commentsResource.update(comments => [comment, ...(comments ?? [])]);
          this.commentControl.reset('');
          this.isSubmitting.set(false);
        },
        error: errors => {
          this.isSubmitting.set(false);
          this.commentFormErrors.set(errors);
        },
      });
  }

  deleteComment(comment: Comment): void {
    const article = this.article();
    if (!article) return;

    this.deleteCommentErrors.set(null);
    this.commentsService
      .delete(comment.id, article.slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.commentsResource.update(comments => comments?.filter(item => item !== comment));
        },
        error: errors => {
          this.deleteCommentErrors.set(errors);
        },
      });
  }
}
