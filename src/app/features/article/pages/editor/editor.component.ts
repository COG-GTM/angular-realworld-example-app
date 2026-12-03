import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Errors } from '../../../../core/models/errors.model';
import { ArticlesService } from '../../services/articles.service';
import { UserService } from '../../../../core/auth/services/user.service';
import { ListErrorsComponent } from '../../../../shared/components/list-errors.component';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

interface ArticleForm {
  title: FormControl<string>;
  description: FormControl<string>;
  body: FormControl<string>;
}

@Component({
  selector: 'app-editor-page',
  templateUrl: './editor.component.html',
  imports: [ListErrorsComponent, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class EditorComponent {
  private readonly articleService = inject(ArticlesService);
  private readonly router = inject(Router);
  private readonly currentUser = inject(UserService).user;
  private readonly params = toSignal(inject(ActivatedRoute).params, { requireSync: true });
  private readonly slug = computed<string | undefined>(() => this.params()['slug']);
  private readonly existingArticle = this.articleService.getResource(this.slug);

  tagList = signal<string[]>([]);
  articleForm: UntypedFormGroup = new FormGroup<ArticleForm>({
    title: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    body: new FormControl('', { nonNullable: true }),
  });
  tagField = new FormControl<string>('', { nonNullable: true });

  errors = signal<Errors | null>(null);
  isSubmitting = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const article = this.existingArticle.hasValue() ? this.existingArticle.value() : undefined;
      if (!article) return;
      if (untracked(this.currentUser)?.username === article.author.username) {
        untracked(() => {
          this.tagList.set(article.tagList);
          this.articleForm.patchValue(article);
        });
      } else {
        void this.router.navigate(['/']);
      }
    });
  }

  addTag() {
    // retrieve tag control
    const tag = this.tagField.value;
    // only add tag if it does not exist yet
    if (tag != null && tag.trim() !== '' && this.tagList().indexOf(tag) < 0) {
      this.tagList.update(tags => [...tags, tag]);
    }
    // clear the input
    this.tagField.reset('');
  }

  removeTag(tagName: string): void {
    this.tagList.update(tags => tags.filter(tag => tag !== tagName));
  }

  submitForm(): void {
    this.isSubmitting.set(true);
    // update any single tag
    this.addTag();

    const slug = this.slug();
    const articleData = {
      ...this.articleForm.value,
      tagList: this.tagList(),
    };

    const observable = slug
      ? this.articleService.update({ ...articleData, slug })
      : this.articleService.create(articleData);

    observable.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: article => this.router.navigate(['/article/', article.slug]),
      error: err => {
        this.errors.set(err);
        this.isSubmitting.set(false);
      },
    });
  }
}
