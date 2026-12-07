import { Inject, Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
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

    const isAuthenticationRequest =
      /^\/api\/accounts\/(login|register|refresh|logout)(?:[?#]|$)/.test(request.url);
    const accessToken = isAuthenticationRequest ? null : this.sessionTokenService.getAccessToken();
    const version = this.sessionTokenService.getVersion();
    const headers: Record<string, string> = { 'X-TaskLane-Request': '1' };
    if (accessToken) headers['Authorization'] = 'Bearer ' + accessToken;
    const authenticatedRequest = request.clone({ setHeaders: headers });

    return next.handle(authenticatedRequest).pipe(
      catchError((error: unknown) => {
        if (!accessToken || !(error instanceof HttpErrorResponse) || error.status !== 401)
          return throwError(() => error);

        return this.sessionTokenService.refreshAfterRejection(accessToken, version).pipe(
          switchMap((replacement) =>
            next
              .handle(
                authenticatedRequest.clone({
                  setHeaders: { Authorization: 'Bearer ' + replacement },
                }),
              )
              .pipe(
                catchError((retryError: unknown) => {
                  if (retryError instanceof HttpErrorResponse && retryError.status === 401)
                    this.sessionTokenService.invalidate(replacement);
                  return throwError(() => retryError);
                }),
              ),
          ),
        );
      }),
    );
  }
}
