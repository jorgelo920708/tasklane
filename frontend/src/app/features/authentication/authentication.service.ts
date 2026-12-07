import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Account, Credentials } from './authentication.models';
@Injectable()
export class AuthenticationService {
  constructor(@Inject(HttpClient) private readonly httpClient: HttpClient) {}
  me() {
    return this.httpClient.get<Account>('/api/accounts/me');
  }
  authenticate(credentials: Credentials, register: boolean) {
    return this.httpClient.post<Account>(
      `/api/accounts/${register ? 'register' : 'login'}`,
      credentials,
    );
  }
  logout() {
    return this.httpClient.post<void>('/api/accounts/logout', {});
  }
}
