import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { dependencyNames } from '../../core/dependency-names';
import { SessionTokenService } from '../../core/session-token.service';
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

  it('loads the authenticated profile', () => {
    service.me().subscribe((result) => expect(result).toEqual(account));
    requests.expectOne('/api/accounts/me').flush(account);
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
        expiresIn: 1800,
      });
      expect(sessionTokenService.getAccessToken()).toBe('test-token');
    }
  });

  it('discards the local token on logout without a server-side session', () => {
    sessionTokenService.setAccessToken('test-token');
    service.logout().subscribe();
    expect(sessionTokenService.getAccessToken()).toBeNull();
    requests.expectNone('/api/accounts/logout');
  });
});
