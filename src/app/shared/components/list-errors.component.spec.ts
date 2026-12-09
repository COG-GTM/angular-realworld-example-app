import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListErrorsComponent } from './list-errors.component';

describe('ListErrorsComponent', () => {
  let fixture: ComponentFixture<ListErrorsComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ListErrorsComponent);
  });

  it('formats each error as "<field> <message>"', () => {
    fixture.componentRef.setInput('errors', { errors: { email: 'is invalid', password: "can't be blank" } });
    fixture.detectChanges();

    const items = Array.from(fixture.nativeElement.querySelectorAll('li') as NodeListOf<HTMLElement>).map(li =>
      li.textContent?.trim(),
    );
    expect(items).toEqual(['email is invalid', "password can't be blank"]);
  });

  it('renders no items when errors is null', () => {
    fixture.componentRef.setInput('errors', null);
    fixture.detectChanges();

    expect(fixture.componentInstance.errorList).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(0);
  });

  it('handles an errors object without an errors map', () => {
    fixture.componentRef.setInput('errors', {} as never);
    expect(fixture.componentInstance.errorList).toEqual([]);
  });
});
