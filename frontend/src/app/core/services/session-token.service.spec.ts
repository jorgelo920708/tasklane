import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Observable, defer } from 'rxjs';
import { dependencyNames } from '../di/dependency-names';
import { SessionTokenService } from './session-token.service';
import { AuthenticationResponse } from '../models/session.models';

describe('SessionTokenService', () => {
  let service: SessionTokenService;
  let requests: HttpTestingController;
  const response: AuthenticationResponse = {
    account: { id: '1', name: 'Alex', email: 'alex@example.test' },
    accessToken: 'test-token',
    tokenType: 'Bearer',
    expiresIn: 900,
  };

  beforeEach(() => {
    sessionStorage.setItem('tasklane_access_token', 'obsolete-token');
    TestBed.configureTestingModule({
      providers: [
        SessionTokenService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: dependencyNames.sessionLockService,
          useValue: { run: (operation: () => Observable<unknown>) => defer(operation) },
        },
      ],
    });
    service = TestBed.inject(SessionTokenService);
    requests = TestBed.inject(HttpTestingController);
  });

  afterEach(() => requests.verify());

  it('keeps the access token only in memory and clears legacy storage', () => {
    expect(service.getAccessToken()).toBeNull();
    expect(sessionStorage.getItem('tasklane_access_token')).toBeNull();
    service.acceptLogin(response);
    expect(service.getAccessToken()).toBe('test-token');
    expect(sessionStorage.getItem('tasklane_access_token')).toBeNull();
    service.clear();
    expect(service.getAccessToken()).toBeNull();
  });

  it('shares one refresh request among concurrent callers', () => {
    const results: string[] = [];
    service.refresh().subscribe((result) => results.push(result.accessToken));
    service.refresh().subscribe((result) => results.push(result.accessToken));
    const request = requests.expectOne('/api/accounts/refresh');
    expect(request.request.headers.get('X-TaskLane-Request')).toBe('1');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush(response);
    expect(results).toEqual(['test-token', 'test-token']);
    expect(service.getAccessToken()).toBe('test-token');
  });

  it('restores a valid cookie without sending a previous bearer token', () => {
    service.restore().subscribe((result) => expect(result).toEqual(response));
    const request = requests.expectOne('/api/accounts/restore');
    expect(request.request.headers.get('X-TaskLane-Request')).toBe('1');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush(response);
    expect(service.getAccessToken()).toBe('test-token');
  });

  it('clears stale access when restoration reports no active session', () => {
    service.acceptLogin(response);
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = service.accessTokenInvalidated$.subscribe(invalidated);
    service.restore().subscribe((result) => expect(result).toBeNull());
    requests
      .expectOne('/api/accounts/restore')
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(service.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });

  it('does not let an in-flight restoration replace a newer login', () => {
    const rejected = jasmine.createSpy('rejected');
    service.restore().subscribe({ error: rejected });
    const request = requests.expectOne('/api/accounts/restore');
    service.acceptLogin({ ...response, accessToken: 'new-login' });
    request.flush(response);
    expect(rejected).toHaveBeenCalled();
    expect(service.getAccessToken()).toBe('new-login');
  });

  it('rejects an empty strict refresh instead of accepting an anonymous result', () => {
    const rejected = jasmine.createSpy('rejected');
    service.refresh().subscribe({ error: rejected });
    requests
      .expectOne('/api/accounts/refresh')
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(rejected).toHaveBeenCalled();
    expect(service.getAccessToken()).toBeNull();
  });

  it('does not refresh or reuse credentials after a different login', () => {
    service.acceptLogin(response);
    const oldVersion = service.getVersion();
    service.acceptLogin({ ...response, accessToken: 'replacement' });
    const rejected = jasmine.createSpy('rejected');
    service.refreshAfterRejection('test-token', oldVersion).subscribe({ error: rejected });
    expect(rejected).toHaveBeenCalled();
    requests.expectNone('/api/accounts/refresh');
    expect(service.getAccessToken()).toBe('replacement');
  });

  it('reuses a token already renewed by another request', () => {
    service.acceptLogin(response);
    service.refresh().subscribe();
    requests.expectOne('/api/accounts/refresh').flush({ ...response, accessToken: 'renewed' });
    service.refreshAfterRejection('test-token', service.getVersion()).subscribe((token) => {
      expect(token).toBe('renewed');
    });
    requests.expectNone('/api/accounts/refresh');
  });

  it('rejects a refresh for a different browser account', () => {
    service.acceptLogin(response);
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = service.accessTokenInvalidated$.subscribe(invalidated);
    service.refresh().subscribe({ error: () => undefined });
    requests.expectOne('/api/accounts/refresh').flush({
      ...response,
      account: { id: '2', name: 'Sam', email: 'sam@example.test' },
    });
    expect(service.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });

  it('invalidates only the current token', () => {
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = service.accessTokenInvalidated$.subscribe(invalidated);
    service.acceptLogin(response);
    service.invalidate('old-token');
    expect(service.getAccessToken()).toBe('test-token');
    expect(invalidated).not.toHaveBeenCalled();
    service.invalidate('test-token');
    expect(service.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });

  it('revokes the session on logout before clearing the token', () => {
    service.acceptLogin(response);
    service.logout().subscribe();
    const logout = requests.expectOne('/api/accounts/logout');
    expect(logout.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(service.getAccessToken()).toBe('test-token');
    logout.flush(null);
    expect(service.getAccessToken()).toBeNull();
  });
});
