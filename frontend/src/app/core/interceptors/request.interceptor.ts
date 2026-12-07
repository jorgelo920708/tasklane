import { Inject, Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { dependencyNames } from '../di/dependency-names';
import { SessionTokenService } from '../services/session-token.service';

@Injectable()
export class RequestInterceptor implements HttpInterceptor {
  constructor(
    @Inject(dependencyNames.sessionTokenService)
    private readonly sessionTokenService: SessionTokenService,
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!request.url.startsWith('/api/')) return next.handle(request);

    const accessToken = this.isSessionEndpoint(request.url)
      ? null
      : this.sessionTokenService.getAccessToken();
    const version = this.sessionTokenService.getVersion();
    const headers: Record<string, string> = { 'X-TaskLane-Request': '1' };
    if (accessToken) headers['Authorization'] = 'Bearer ' + accessToken;
    const authenticatedRequest = request.clone({ setHeaders: headers });

    return next.handle(authenticatedRequest).pipe(
      catchError((error: unknown) => {
        if (!accessToken || !this.isUnauthorized(error)) {
          return throwError(() => error);
        }

        return this.sessionTokenService
          .refreshAfterRejection(accessToken, version)
          .pipe(
            switchMap((replacement) => this.retryRequest(authenticatedRequest, next, replacement)),
          );
      }),
    );
  }

  private isSessionEndpoint(url: string): boolean {
    return /^\/api\/accounts\/(login|register|restore|refresh|logout)(?:[?#]|$)/.test(url);
  }

  private isUnauthorized(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 401;
  }

  private retryRequest(
    request: HttpRequest<unknown>,
    next: HttpHandler,
    accessToken: string,
  ): Observable<HttpEvent<unknown>> {
    const authorizedRequest = request.clone({
      setHeaders: { Authorization: 'Bearer ' + accessToken },
    });

    return next.handle(authorizedRequest).pipe(
      catchError((error: unknown) => {
        if (this.isUnauthorized(error)) {
          this.sessionTokenService.invalidate(accessToken);
        }
        return throwError(() => error);
      }),
    );
  }
}
