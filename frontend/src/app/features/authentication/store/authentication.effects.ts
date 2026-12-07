import { Inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { errorMessage } from '../../../core/utils/error-message';
import { SessionTokenService } from '../../../core/services/session-token.service';
import { AuthenticationService } from '../services/authentication.service';
import { authenticationActions } from './authentication.actions';

@Injectable()
export class AuthenticationEffects {
  readonly restore$ = createEffect(() =>
    this.actions$.pipe(
      ofType(authenticationActions.restore),
      exhaustMap(() =>
        this.authenticationService.restoreSession().pipe(
          map((account) => authenticationActions.restored({ account })),
          catchError(() => of(authenticationActions.restored({ account: null }))),
        ),
      ),
    ),
  );

  readonly submit$ = createEffect(() =>
    this.actions$.pipe(
      ofType(authenticationActions.submit),
      exhaustMap(({ credentials, register }) =>
        this.authenticationService.authenticate(credentials, register).pipe(
          map((account) => authenticationActions.authenticated({ account })),
          catchError((error) => of(authenticationActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly navigate$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(authenticationActions.authenticated),
        tap(() => void this.router.navigate(['/tasks'])),
      ),
    { dispatch: false },
  );

  readonly logout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(authenticationActions.logout),
      exhaustMap(() =>
        this.authenticationService.logout().pipe(
          map(() => authenticationActions.loggedOut()),
          catchError((error) => of(authenticationActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );

  readonly sessionExpired$ = createEffect(() =>
    this.sessionTokenService.accessTokenInvalidated$.pipe(
      map(() => authenticationActions.loggedOut()),
    ),
  );

  readonly loggedOut$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(authenticationActions.loggedOut),
        tap(() => void this.router.navigate(['/login'])),
      ),
    { dispatch: false },
  );

  constructor(
    @Inject(Actions) private readonly actions$: Actions,
    @Inject(dependencyNames.authenticationService)
    private readonly authenticationService: AuthenticationService,
    @Inject(Router) private readonly router: Router,
    @Inject(dependencyNames.sessionTokenService)
    private readonly sessionTokenService: SessionTokenService,
  ) {}
}
