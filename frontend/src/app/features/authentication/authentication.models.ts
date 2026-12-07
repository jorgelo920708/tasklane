export type { Account, AuthenticationResponse } from '../../core/session.models';

export interface Credentials {
  email: string;
  password: string;
  name?: string;
}
