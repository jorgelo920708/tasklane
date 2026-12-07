import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Observable, defer } from 'rxjs';
import { dependencyNames } from '../../core/di/dependency-names';
import { SessionTokenService } from '../../core/services/session-token.service';
import { AuthenticationService } from './authentication.service';

describe('AuthenticationService', () => {
  let service: AuthenticationService;
  let requests: HttpTestingController;
  let sessionTokenService: SessionTokenService;
  const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
  const credentials = { email: account.email, password: 'password' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthenticationService,
        SessionTokenService,
        {
          provide: dependencyNames.sessionLockService,
          useValue: { run: (operation: () => Observable<unknown>) => defer(operation) },
        },
        { provide: dependencyNames.sessionTokenService, useExisting: SessionTokenService },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthenticationService);
    requests = TestBed.inject(HttpTestingController);
    sessionTokenService = TestBed.inject(SessionTokenService);
    sessionTokenService.clear();
  });

  afterEach(() => {
    requests.verify();
    sessionTokenService.clear();
  });

  it('restores the session through the refresh cookie', () => {
    service.restoreSession().subscribe((result) => expect(result).toEqual(account));
    requests
      .expectOne('/api/accounts/restore')
      .flush({ account, accessToken: 'restored', tokenType: 'Bearer', expiresIn: 900 });
    expect(sessionTokenService.getAccessToken()).toBe('restored');
  });

  it('returns an anonymous session without a failed refresh request', () => {
    service.restoreSession().subscribe((result) => expect(result).toBeNull());
    requests
      .expectOne('/api/accounts/restore')
      .flush(null, { status: 204, statusText: 'No Content' });
    requests.expectNone('/api/accounts/refresh');
    expect(sessionTokenService.getAccessToken()).toBeNull();
  });

  it('stores access tokens from login and registration and returns only the profile', () => {
    for (const register of [false, true]) {
      service
        .authenticate(credentials, register)
        .subscribe((result) => expect(result).toEqual(account));
      requests.expectOne('/api/accounts/' + (register ? 'register' : 'login')).flush({
        account,
        accessToken: 'test-token',
        tokenType: 'Bearer',
        expiresIn: 900,
      });
      expect(sessionTokenService.getAccessToken()).toBe('test-token');
    }
  });

  it('revokes the server-side session and clears the in-memory token', () => {
    sessionTokenService.acceptLogin({
      account,
      accessToken: 'test-token',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    service.logout().subscribe();
    requests.expectOne('/api/accounts/logout').flush(null);
    expect(sessionTokenService.getAccessToken()).toBeNull();
  });
});
