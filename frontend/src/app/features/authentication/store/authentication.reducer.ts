import { createReducer, on } from '@ngrx/store';
import { authenticationActions } from './authentication.actions';
import { authenticationInitialState } from './authentication.state';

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
