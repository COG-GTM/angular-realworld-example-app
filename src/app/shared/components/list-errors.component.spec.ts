import { ComponentFixture, TestBed, getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { ListErrorsComponent } from './list-errors.component';

describe('ListErrorsComponent', () => {
  beforeAll(() => {
    getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
  });

  let fixture: ComponentFixture<ListErrorsComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ListErrorsComponent);
    fixture.autoDetectChanges();
  });

  const messages = () =>
    Array.from(fixture.nativeElement.querySelectorAll('li') as NodeListOf<HTMLElement>).map(li =>
      li.textContent?.trim(),
    );

  it('renders nothing when there are no errors', async () => {
    await fixture.whenStable();
    expect(messages()).toEqual([]);
  });

  it('re-renders when the errors input changes', async () => {
    fixture.componentRef.setInput('errors', { errors: { email: 'is invalid', password: "can't be blank" } });
    await fixture.whenStable();
    expect(fixture.componentInstance.errorList()).toEqual(['email is invalid', "password can't be blank"]);
    expect(messages()).toEqual(['email is invalid', "password can't be blank"]);

    fixture.componentRef.setInput('errors', null);
    await fixture.whenStable();
    expect(messages()).toEqual([]);
  });
});
