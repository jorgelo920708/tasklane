import { Inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
  createActionGroup,
  props,
  emptyProps,
  createReducer,
  on,
  createFeatureSelector,
  createSelector,
  Store,
} from '@ngrx/store';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { dependencyNames } from '../../core/dependency-names';
import { errorMessage } from '../../core/error-message';
import { SessionTokenService } from '../../core/session-token.service';
import { Account, Credentials } from './authentication.models';
import { AuthenticationService } from './authentication.service';
export const authenticationActions = createActionGroup({
  source: 'Authentication',
  events: {
    Restore: emptyProps(),
    Restored: props<{ account: Account | null }>(),
    Submit: props<{ credentials: Credentials; register: boolean }>(),
    Authenticated: props<{ account: Account }>(),
    Failed: props<{ error: string }>(),
    Logout: emptyProps(),
    'Logged Out': emptyProps(),
  },
});
export interface AuthenticationState {
  account: Account | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
}
export const authenticationInitialState: AuthenticationState = {
  account: null,
  initialized: false,
  loading: false,
  error: null,
};
export const authenticationReducer = createReducer(
  authenticationInitialState,
  on(
    authenticationActions.restore,
    authenticationActions.submit,
    authenticationActions.logout,
    (state) => ({
      ...state,
      loading: true,
      error: null,
    }),
  ),
  on(authenticationActions.restored, (state, { account }) => ({
    ...state,
    account,
    initialized: true,
    loading: false,
  })),
  on(authenticationActions.authenticated, (state, { account }) => ({
    ...state,
    account,
    initialized: true,
    loading: false,
    error: null,
  })),
  on(authenticationActions.failed, (state, { error }) => ({ ...state, error, loading: false })),
  on(authenticationActions.loggedOut, () => ({ ...authenticationInitialState, initialized: true })),
);
export const selectAuthentication = createFeatureSelector<AuthenticationState>('authentication');
export const selectAccount = createSelector(selectAuthentication, (state) => state.account);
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
@Injectable()
export class AuthenticationFacade {
  readonly authenticationViewModel$ = this.store.select(selectAuthentication);
  readonly account$ = this.store.select(selectAccount);
  constructor(@Inject(Store) private readonly store: Store) {}
  restore() {
    this.store.dispatch(authenticationActions.restore());
  }
  submit(credentials: Credentials, register: boolean) {
    this.store.dispatch(authenticationActions.submit({ credentials, register }));
  }
  logout() {
    this.store.dispatch(authenticationActions.logout());
  }
}
