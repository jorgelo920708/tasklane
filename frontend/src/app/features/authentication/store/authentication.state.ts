import { Account } from '../models/authentication.models';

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
