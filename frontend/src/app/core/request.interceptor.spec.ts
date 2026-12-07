import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { dependencyNames } from './dependency-names';
import { RequestInterceptor } from './request.interceptor';
import { SessionTokenService } from './session-token.service';

describe('RequestInterceptor', () => {
  let httpClient: HttpClient;
  let requests: HttpTestingController;
  let sessionTokenService: SessionTokenService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        SessionTokenService,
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
    sessionTokenService.setAccessToken('test-token');
    httpClient.post('/api/tasks', {}).subscribe();
    const request = requests.expectOne('/api/tasks');
    expect(request.request.headers.get('X-TaskLane-Request')).toBe('1');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({});
  });

  it('does not send credentials to external URLs', () => {
    sessionTokenService.setAccessToken('test-token');
    httpClient.get('https://example.test/api/tasks').subscribe();
    const request = requests.expectOne('https://example.test/api/tasks');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    expect(request.request.headers.has('X-TaskLane-Request')).toBeFalse();
    request.flush({});
  });

  it('does not send a previous token to login or invalidate it on invalid credentials', () => {
    sessionTokenService.setAccessToken('test-token');
    httpClient.post('/api/accounts/login', {}).subscribe({ error: () => undefined });
    const request = requests.expectOne('/api/accounts/login');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sessionTokenService.getAccessToken()).toBe('test-token');
  });

  it('clears a rejected token and emits a session invalidation event', () => {
    sessionTokenService.setAccessToken('expired-token');
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = sessionTokenService.accessTokenInvalidated$.subscribe(invalidated);
    httpClient.get('/api/tasks').subscribe({ error: () => undefined });
    requests.expectOne('/api/tasks').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sessionTokenService.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });

  it('allows anonymous requests and preserves the token on other errors', () => {
    httpClient.get('/api/accounts/me').subscribe({ error: () => undefined });
    const anonymous = requests.expectOne('/api/accounts/me');
    expect(anonymous.request.headers.has('Authorization')).toBeFalse();
    anonymous.flush({}, { status: 401, statusText: 'Unauthorized' });
    sessionTokenService.setAccessToken('current-token');
    httpClient.get('/api/tasks').subscribe({ error: () => undefined });
    requests.expectOne('/api/tasks').flush({}, { status: 500, statusText: 'Server error' });
    expect(sessionTokenService.getAccessToken()).toBe('current-token');
  });
});
