import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Observable, defer } from 'rxjs';
import { AuthenticationResponse } from '../models/session.models';
import { dependencyNames } from '../di/dependency-names';
import { RequestInterceptor } from './request.interceptor';
import { SessionTokenService } from '../services/session-token.service';

describe('RequestInterceptor', () => {
  let httpClient: HttpClient;
  let requests: HttpTestingController;
  let sessionTokenService: SessionTokenService;
  const response: AuthenticationResponse = {
    account: { id: '1', name: 'Alex', email: 'alex@example.test' },
    accessToken: 'test-token',
    tokenType: 'Bearer',
    expiresIn: 900,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        SessionTokenService,
        {
          provide: dependencyNames.sessionLockService,
          useValue: { run: (operation: () => Observable<unknown>) => defer(operation) },
        },
        { provide: dependencyNames.sessionTokenService, useExisting: SessionTokenService },
        { provide: HTTP_INTERCEPTORS, useClass: RequestInterceptor, multi: true },
      ],
    });
    httpClient = TestBed.inject(HttpClient);
    requests = TestBed.inject(HttpTestingController);
    sessionTokenService = TestBed.inject(SessionTokenService);
    sessionTokenService.clear();
  });

  afterEach(() => {
    requests.verify();
    sessionTokenService.clear();
  });

  it('attaches bearer authentication to same-origin API requests', () => {
    sessionTokenService.acceptLogin({ ...response, accessToken: 'test-token' });
    httpClient.post('/api/tasks', {}).subscribe();
    const request = requests.expectOne('/api/tasks');
    expect(request.request.headers.get('X-TaskLane-Request')).toBe('1');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({});
  });

  it('does not send credentials to external URLs', () => {
    sessionTokenService.acceptLogin({ ...response, accessToken: 'test-token' });
    httpClient.get('https://example.test/api/tasks').subscribe();
    const request = requests.expectOne('https://example.test/api/tasks');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    expect(request.request.headers.has('X-TaskLane-Request')).toBeFalse();
    request.flush({});
  });

  it('does not send a previous token to login or invalidate it on invalid credentials', () => {
    sessionTokenService.acceptLogin({ ...response, accessToken: 'test-token' });
    httpClient.post('/api/accounts/login', {}).subscribe({ error: () => undefined });
    const request = requests.expectOne('/api/accounts/login');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sessionTokenService.getAccessToken()).toBe('test-token');
  });

  it('refreshes once and retries concurrent rejected API requests', () => {
    sessionTokenService.acceptLogin(response);
    httpClient.get('/api/tasks').subscribe();
    httpClient.get('/api/accounts/me').subscribe();
    requests.expectOne('/api/tasks').flush({}, { status: 401, statusText: 'Unauthorized' });
    requests.expectOne('/api/accounts/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    requests.expectOne('/api/accounts/refresh').flush({ ...response, accessToken: 'renewed' });
    for (const path of ['/api/tasks', '/api/accounts/me']) {
      const retry = requests.expectOne(path);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer renewed');
      retry.flush({});
    }
    expect(sessionTokenService.getAccessToken()).toBe('renewed');
  });

  it('clears the session when the refresh cookie is rejected', () => {
    sessionTokenService.acceptLogin(response);
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = sessionTokenService.accessTokenInvalidated$.subscribe(invalidated);
    httpClient.get('/api/tasks').subscribe({ error: () => undefined });
    requests.expectOne('/api/tasks').flush({}, { status: 401, statusText: 'Unauthorized' });
    requests
      .expectOne('/api/accounts/refresh')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sessionTokenService.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });

  it('does not refresh again when the retried request is unauthorized', () => {
    sessionTokenService.acceptLogin(response);
    httpClient.get('/api/tasks').subscribe({ error: () => undefined });
    requests.expectOne('/api/tasks').flush({}, { status: 401, statusText: 'Unauthorized' });
    requests.expectOne('/api/accounts/refresh').flush({ ...response, accessToken: 'renewed' });
    requests.expectOne('/api/tasks').flush({}, { status: 401, statusText: 'Unauthorized' });
    requests.expectNone('/api/accounts/refresh');
    expect(sessionTokenService.getAccessToken()).toBeNull();
  });

  it('allows anonymous requests and preserves the token on other errors', () => {
    httpClient.get('/api/accounts/me').subscribe({ error: () => undefined });
    const anonymous = requests.expectOne('/api/accounts/me');
    expect(anonymous.request.headers.has('Authorization')).toBeFalse();
    anonymous.flush({}, { status: 401, statusText: 'Unauthorized' });
    sessionTokenService.acceptLogin({ ...response, accessToken: 'current-token' });
    httpClient.get('/api/tasks').subscribe({ error: () => undefined });
    requests.expectOne('/api/tasks').flush({}, { status: 500, statusText: 'Server error' });
    expect(sessionTokenService.getAccessToken()).toBe('current-token');
  });
});
