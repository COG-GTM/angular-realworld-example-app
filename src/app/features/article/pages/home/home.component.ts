import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TagsService } from '../../services/tags.service';
import { ArticleListConfig } from '../../models/article-list-config.model';
import { NgClass } from '@angular/common';
import { ArticleListComponent } from '../../components/article-list.component';
import { UserService } from '../../../../core/auth/services/user.service';
import { RxLet } from '@rx-angular/template/let';

@Component({
  selector: 'app-home-page',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  imports: [NgClass, ArticleListComponent, RxLet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HomeComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isAuthenticated = inject(UserService).authenticated;
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly queryParams = toSignal(this.route.queryParamMap, { requireSync: true });

  private readonly feed = computed(() => this.queryParams().get('feed'));
  protected readonly redirectToLogin = computed(() => this.feed() === 'following' && !this.isAuthenticated());

  readonly listConfig = computed<ArticleListConfig>(
    () => {
      const tag = this.params().get('tag');
      if (tag) return { type: 'all', filters: { tag } };
      return { type: this.feed() === 'following' ? 'feed' : 'all', filters: {} };
    },
    { equal: (a, b) => a.type === b.type && a.filters.tag === b.filters.tag },
  );
  readonly currentPage = computed(() => parseInt(this.queryParams().get('page') ?? '1', 10) || 1);
  readonly isFollowingFeed = computed(() => this.listConfig().type === 'feed');

  readonly tags = inject(TagsService).getAllResource();

  constructor() {
    effect(() => {
      if (this.redirectToLogin()) {
        void this.router.navigate(['/login']);
      }
    });
  }

  onPageChange(page: number): void {
    const queryParams: { page?: number; feed?: string } = {};

    const currentFeed = this.feed();
    if (currentFeed) {
      queryParams.feed = currentFeed;
    }

    // Only add page param if not page 1
    if (page > 1) {
      queryParams.page = page;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
    });
  }
}
