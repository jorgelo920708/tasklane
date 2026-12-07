import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Account, Credentials } from '../models/authentication.models';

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
