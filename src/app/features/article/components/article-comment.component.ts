import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { UserService } from '../../../core/auth/services/user.service';
import { RouterLink } from '@angular/router';
import { Comment } from '../models/comment.model';
import { DatePipe } from '@angular/common';
import { DefaultImagePipe } from '../../../shared/pipes/default-image.pipe';

@Component({
  selector: 'app-article-comment',
  template: `
    @let c = comment();
    <div class="card">
      <div class="card-block">
        <p class="card-text">
          {{ c.body }}
        </p>
      </div>
      <div class="card-footer">
        <a class="comment-author" [routerLink]="['/profile', c.author.username]">
          <img [src]="c.author.image | defaultImage" class="comment-author-img" />
        </a>
        &nbsp;
        <a class="comment-author" [routerLink]="['/profile', c.author.username]">
          {{ c.author.username }}
        </a>
        <span class="date-posted">
          {{ c.createdAt | date: 'longDate' }}
        </span>
        @if (canModify()) {
          <span class="mod-options">
            <i class="ion-trash-a" (click)="delete.emit(true)"></i>
          </span>
        }
      </div>
    </div>
  `,
  imports: [RouterLink, DatePipe, DefaultImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleCommentComponent {
  private readonly currentUser = inject(UserService).user;

  readonly comment = input.required<Comment>();
  readonly delete = output<boolean>();

  readonly canModify = computed(() => this.currentUser()?.username === this.comment().author.username);
}
