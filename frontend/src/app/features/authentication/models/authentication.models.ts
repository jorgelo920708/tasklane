export type { Account, AuthenticationResponse } from '../../../core/models/session.models';

export interface Credentials {
  email: string;
  password: string;
  name?: string;
}
