import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthenticationState } from './authentication.state';

export const selectAuthentication = createFeatureSelector<AuthenticationState>('authentication');
export const selectAccount = createSelector(selectAuthentication, (state) => state.account);
