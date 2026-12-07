import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs';
import { dependencyNames } from '../../core/dependency-names';
import { SessionLockService } from '../../core/session-lock.service';
import { SessionTokenService } from '../../core/session-token.service';
import { AuthenticationResponse, Credentials } from './authentication.models';

@Injectable()
export class AuthenticationService {
  constructor(
    @Inject(HttpClient) private readonly httpClient: HttpClient,
    @Inject(dependencyNames.sessionTokenService)
    private readonly sessionTokenService: SessionTokenService,
    @Inject(dependencyNames.sessionLockService)
    private readonly sessionLock: SessionLockService,
  ) {}

  restoreSession() {
    return this.sessionTokenService.refresh().pipe(map((response) => response.account));
  }

  authenticate(credentials: Credentials, register: boolean) {
    return this.sessionLock.run(() =>
      this.httpClient
        .post<AuthenticationResponse>(
          `/api/accounts/${register ? 'register' : 'login'}`,
          credentials,
        )
        .pipe(
          tap((response) => this.sessionTokenService.acceptLogin(response)),
          map((response) => response.account),
        ),
    );
  }

  logout() {
    return this.sessionTokenService.logout();
  }
}
