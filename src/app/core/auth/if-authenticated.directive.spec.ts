import { describe, it, expect, beforeEach } from 'vitest';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { IfAuthenticatedDirective } from './if-authenticated.directive';
import { UserService } from './services/user.service';

@Component({
  imports: [IfAuthenticatedDirective],
  template: `
    <span class="auth" *ifAuthenticated="true">signed in</span>
    <span class="anon" *ifAuthenticated="false">signed out</span>
  `,
})
class HostComponent {}

describe('IfAuthenticatedDirective', () => {
  let isAuthenticated: BehaviorSubject<boolean>;
  let fixture: ComponentFixture<HostComponent>;

  const query = (selector: string) => fixture.nativeElement.querySelector(selector);

  beforeEach(() => {
    isAuthenticated = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      providers: [{ provide: UserService, useValue: { isAuthenticated } }],
    });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('shows only the unauthenticated template when signed out', () => {
    expect(query('.auth')).toBeNull();
    expect(query('.anon')).not.toBeNull();
  });

  it('swaps templates when authentication state changes', () => {
    isAuthenticated.next(true);
    fixture.detectChanges();
    expect(query('.auth')).not.toBeNull();
    expect(query('.anon')).toBeNull();

    isAuthenticated.next(false);
    fixture.detectChanges();
    expect(query('.auth')).toBeNull();
    expect(query('.anon')).not.toBeNull();
  });
});
