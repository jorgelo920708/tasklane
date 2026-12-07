import { Inject, Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { dependencyNames } from './dependency-names';
import { SessionTokenService } from './session-token.service';

@Injectable()
export class RequestInterceptor implements HttpInterceptor {
  constructor(
    @Inject(dependencyNames.sessionTokenService)
    private readonly sessionTokenService: SessionTokenService,
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!request.url.startsWith('/api/')) return next.handle(request);

    const isAuthenticationRequest = /^\/api\/accounts\/(login|register)(?:[?#]|$)/.test(
      request.url,
    );
    const accessToken = isAuthenticationRequest ? null : this.sessionTokenService.getAccessToken();
    const headers: Record<string, string> = { 'X-TaskLane-Request': '1' };
    if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

    return next.handle(request.clone({ setHeaders: headers })).pipe(
      catchError((error: unknown) => {
        if (accessToken && error instanceof HttpErrorResponse && error.status === 401) {
          this.sessionTokenService.invalidate(accessToken);
        }
        return throwError(() => error);
      }),
    );
  }
}
