import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UserService } from '../../../../core/auth/services/user.service';
import { Profile } from '../../models/profile.model';
import { ProfileService } from '../../services/profile.service';
import { FollowButtonComponent } from '../../components/follow-button.component';
import { Errors } from '../../../../core/models/errors.model';
import { ListErrorsComponent } from '../../../../shared/components/list-errors.component';
import { DefaultImagePipe } from '../../../../shared/pipes/default-image.pipe';

@Component({
  selector: 'app-profile-page',
  templateUrl: './profile.component.html',
  imports: [FollowButtonComponent, RouterLink, RouterLinkActive, RouterOutlet, ListErrorsComponent, DefaultImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  private readonly currentUser = inject(UserService).user;
  private readonly params = toSignal(inject(ActivatedRoute).params, { requireSync: true });

  private readonly profileResource = inject(ProfileService).getResource(() => this.params()['username']);
  readonly profile = computed(() => (this.profileResource.hasValue() ? this.profileResource.value() : undefined));
  readonly isUser = computed(() => !!this.profile() && this.profile()?.username === this.currentUser()?.username);
  readonly errors = computed<Errors | null>(() => {
    const error = this.profileResource.error();
    if (!error) return null;
    return (error.cause as Partial<Errors> | undefined)?.errors
      ? (error.cause as Errors)
      : { errors: { error: 'Failed to load profile' } };
  });

  onToggleFollowing(profile: Profile) {
    this.profileResource.set(profile);
  }
}
