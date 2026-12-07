import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, map, of, tap } from 'rxjs';
import { dependencyNames } from '../../core/dependency-names';
import { SessionTokenService } from '../../core/session-token.service';
import { Account, AuthenticationResponse, Credentials } from './authentication.models';

@Injectable()
export class AuthenticationService {
  constructor(
    @Inject(HttpClient) private readonly httpClient: HttpClient,
    @Inject(dependencyNames.sessionTokenService)
    private readonly sessionTokenService: SessionTokenService,
  ) {}

  me() {
    return this.httpClient.get<Account>('/api/accounts/me');
  }

  authenticate(credentials: Credentials, register: boolean) {
    return this.httpClient
      .post<AuthenticationResponse>(`/api/accounts/${register ? 'register' : 'login'}`, credentials)
      .pipe(
        tap((response) => this.sessionTokenService.setAccessToken(response.accessToken)),
        map((response) => response.account),
      );
  }

  logout() {
    // The API validates stateless access tokens; logout discards the client's token.
    return defer(() => {
      this.sessionTokenService.clear();
      return of(undefined);
    });
  }
}
