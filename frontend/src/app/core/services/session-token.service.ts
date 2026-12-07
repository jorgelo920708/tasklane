import { DOCUMENT } from '@angular/common';
import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import {
  Observable,
  Subject,
  catchError,
  defer,
  finalize,
  map,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { dependencyNames } from '../di/dependency-names';
import { SessionLockService } from './session-lock.service';
import { AuthenticationResponse } from '../models/session.models';

@Injectable()
export class SessionTokenService {
  private readonly httpClient: HttpClient;
  private access: { token: string; accountId: string } | null = null;
  private version = 0;
  private refreshRequest$: Observable<AuthenticationResponse> | null = null;
  private readonly invalidated = new Subject<void>();
  readonly accessTokenInvalidated$ = this.invalidated.asObservable();

  constructor(
    @Inject(HttpBackend) backend: HttpBackend,
    @Inject(DOCUMENT) document: Document,
    @Inject(dependencyNames.sessionLockService) private readonly sessionLock: SessionLockService,
  ) {
    // Bypass the bearer interceptor for session requests to avoid recursive refresh.
    this.httpClient = new HttpClient(backend);
    try {
      document.defaultView?.sessionStorage.removeItem('tasklane_access_token');
    } catch {
      // Storage may be unavailable; new credentials are never written to it.
    }
  }

  getAccessToken(): string | null {
    return this.access?.token ?? null;
  }

  getVersion(): number {
    return this.version;
  }

  acceptLogin(response: AuthenticationResponse): void {
    this.clear();
    this.accept(response);
  }

  clear(): void {
    this.version++;
    this.access = null;
    this.refreshRequest$ = null;
  }

  invalidate(expectedToken: string): void {
    if (this.getAccessToken() !== expectedToken) return;
    this.clear();
    this.invalidated.next();
  }

  restore(): Observable<AuthenticationResponse | null> {
    const expectedVersion = this.version;
    return this.sessionLock.run(() => this.requestSession('restore', expectedVersion));
  }

  refresh(expectedVersion = this.version): Observable<AuthenticationResponse> {
    return defer(() => {
      if (expectedVersion !== this.version) return throwError(() => new Error('Session changed.'));
      if (this.refreshRequest$) return this.refreshRequest$;

      const request$: Observable<AuthenticationResponse> = this.sessionLock
        .run(() =>
          this.requestSession('refresh', expectedVersion).pipe(
            map((response) => {
              if (!response) throw new Error('Session expired or invalid.');
              return response;
            }),
          ),
        )
        .pipe(
          finalize(() => {
            if (this.refreshRequest$ === request$) this.refreshRequest$ = null;
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );

      this.refreshRequest$ = request$;
      return request$;
    });
  }

  refreshAfterRejection(rejectedToken: string, version: number): Observable<string> {
    return defer(() => {
      const current = this.getAccessToken();
      if (version !== this.version || !current)
        return throwError(() => new Error('Session changed.'));
      return current !== rejectedToken
        ? of(current)
        : this.refresh(version).pipe(map((response) => response.accessToken));
    });
  }

  logout(): Observable<void> {
    return this.sessionLock.run(() => {
      const token = this.getAccessToken();
      const headers: Record<string, string> = { 'X-TaskLane-Request': '1' };
      if (token) headers['Authorization'] = 'Bearer ' + token;
      return this.httpClient
        .post<void>('/api/accounts/logout', {}, { headers })
        .pipe(tap(() => this.clear()));
    });
  }

  private requestSession(
    operation: 'restore' | 'refresh',
    expectedVersion: number,
  ): Observable<AuthenticationResponse | null> {
    if (expectedVersion !== this.version) {
      return throwError(() => new Error('Session changed.'));
    }

    return this.httpClient
      .post<AuthenticationResponse | null>(
        `/api/accounts/${operation}`,
        {},
        { headers: { 'X-TaskLane-Request': '1' } },
      )
      .pipe(
        map((response) => this.acceptSessionResponse(response, expectedVersion)),
        catchError((error: unknown) => this.handleSessionError(error, expectedVersion)),
      );
  }

  private acceptSessionResponse(
    response: AuthenticationResponse | null,
    expectedVersion: number,
  ): AuthenticationResponse | null {
    if (expectedVersion !== this.version) {
      throw new Error('Session changed.');
    }

    if (!response) {
      const token = this.getAccessToken();
      if (token) this.invalidate(token);
      return null;
    }

    if (this.access && this.access.accountId !== response.account.id) {
      this.invalidate(this.access.token);
      throw new Error('The browser account changed. Sign in again.');
    }

    this.accept(response);
    return response;
  }

  private handleSessionError(error: unknown, expectedVersion: number): Observable<never> {
    const token = this.getAccessToken();
    const credentialsRejected =
      error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);

    if (expectedVersion === this.version && token && credentialsRejected) {
      this.invalidate(token);
    }

    return throwError(() => error);
  }

  private accept(response: AuthenticationResponse): void {
    this.access = { token: response.accessToken, accountId: response.account.id };
  }
}
