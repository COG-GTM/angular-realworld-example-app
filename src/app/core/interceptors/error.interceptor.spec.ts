import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { errorInterceptor } from './error.interceptor';
import { UserService } from '../auth/services/user.service';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let userService: { purgeAuth: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    userService = { purgeAuth: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: UserService, useValue: userService },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('passes successful responses through', async () => {
    const result = firstValueFrom(http.get('/tags'));
    httpMock.expectOne('/tags').flush({ tags: ['a'] });
    expect(await result).toEqual({ tags: ['a'] });
  });

  it('purges auth on 401 from non-/user endpoints', async () => {
    const result = firstValueFrom(http.get('/articles/feed'));
    httpMock
      .expectOne('/articles/feed')
      .flush({ errors: { token: ['expired'] } }, { status: 401, statusText: 'Unauthorized' });

    await expect(result).rejects.toEqual({ errors: { token: ['expired'] }, status: 401 });
    expect(userService.purgeAuth).toHaveBeenCalledTimes(1);
  });

  it('does not purge auth on 401 from /user', async () => {
    const result = firstValueFrom(http.get('/user'));
    httpMock.expectOne('/user').flush({ errors: { token: ['invalid'] } }, { status: 401, statusText: 'Unauthorized' });

    await expect(result).rejects.toMatchObject({ status: 401 });
    expect(userService.purgeAuth).not.toHaveBeenCalled();
  });

  it('keeps validation errors from the response body', async () => {
    const result = firstValueFrom(http.post('/users', {}));
    httpMock
      .expectOne('/users')
      .flush({ errors: { email: ['has already been taken'] } }, { status: 422, statusText: 'Unprocessable' });

    await expect(result).rejects.toEqual({ errors: { email: ['has already been taken'] }, status: 422 });
    expect(userService.purgeAuth).not.toHaveBeenCalled();
  });

  it('falls back to a network error message when the body has no errors', async () => {
    const result = firstValueFrom(http.get('/tags'));
    httpMock.expectOne('/tags').flush('Internal error', { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toEqual({
      errors: { network: ['Unable to connect. Please check your internet connection.'] },
      status: 500,
    });
  });

  it('handles network failures (status 0)', async () => {
    const result = firstValueFrom(http.get('/tags'));
    httpMock.expectOne('/tags').error(new ProgressEvent('error'), { status: 0 });

    await expect(result).rejects.toMatchObject({ status: 0, errors: { network: expect.any(Array) } });
  });
});
