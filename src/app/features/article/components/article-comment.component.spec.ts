import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ArticleCommentComponent } from './article-comment.component';
import { UserService } from '../../../core/auth/services/user.service';
import { User } from '../../../core/auth/user.model';
import { mockComment, mockUser } from '../../../../testing/fixtures';

describe('ArticleCommentComponent', () => {
  let fixture: ComponentFixture<ArticleCommentComponent>;
  let currentUser: BehaviorSubject<User | null>;

  beforeEach(() => {
    currentUser = new BehaviorSubject<User | null>(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: UserService, useValue: { currentUser } }],
    });
    fixture = TestBed.createComponent(ArticleCommentComponent);
    fixture.componentInstance.comment = mockComment;
  });

  it('renders the comment body and author', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.card-text')?.textContent?.trim()).toBe(mockComment.body);
    expect(el.querySelectorAll('.comment-author')[1].textContent?.trim()).toBe('jake');
  });

  it('hides the delete option for other users', () => {
    currentUser.next({ ...mockUser, username: 'someone-else' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.mod-options')).toBeNull();
  });

  it('shows the delete option to the author and emits on click', () => {
    currentUser.next(mockUser);
    let deleted = false;
    fixture.componentInstance.delete.subscribe(() => (deleted = true));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.mod-options i').click();
    expect(deleted).toBe(true);
  });
});
