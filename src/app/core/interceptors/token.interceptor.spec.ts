import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { tokenInterceptor } from './token.interceptor';
import { JwtService } from '../auth/services/jwt.service';

describe('tokenInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let token: string | undefined;

  beforeEach(() => {
    token = undefined;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([tokenInterceptor])),
        provideHttpClientTesting(),
        { provide: JwtService, useValue: { getToken: () => token } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('adds the Authorization header when a token exists', () => {
    token = 'abc.def';
    http.get('/user').subscribe();
    const req = httpMock.expectOne('/user');
    expect(req.request.headers.get('Authorization')).toBe('Token abc.def');
    req.flush({});
  });

  it('does not add the Authorization header without a token', () => {
    http.get('/tags').subscribe();
    const req = httpMock.expectOne('/tags');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
