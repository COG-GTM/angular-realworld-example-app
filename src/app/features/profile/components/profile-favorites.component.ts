import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ArticleListComponent } from '../../article/components/article-list.component';
import { ProfileService } from '../services/profile.service';
import { ArticleListConfig } from '../../article/models/article-list-config.model';

@Component({
  selector: 'app-profile-favorites',
  template: `@if (favoritesConfig(); as config) {
    <app-article-list [limit]="10" [config]="config" />
  }`,
  imports: [ArticleListComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class ProfileFavoritesComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.parent!.params, { requireSync: true });

  readonly profile = inject(ProfileService).getResource(() => this.params()['username']);
  private readonly username = computed(() => (this.profile.hasValue() ? this.profile.value().username : undefined));

  readonly favoritesConfig = computed<ArticleListConfig | null>(() => {
    const username = this.username();
    return username ? { type: 'all', filters: { favorited: username } } : null;
  });
}
