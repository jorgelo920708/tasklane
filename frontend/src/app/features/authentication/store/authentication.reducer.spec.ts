import { authenticationActions } from './authentication.actions';
import { authenticationReducer } from './authentication.reducer';
import { authenticationInitialState } from './authentication.state';

const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
const credentials = { email: account.email, password: 'ValidPassword123!' };

describe('authenticationReducer', () => {
  it('loads, authenticates, reports failures, and clears a session', () => {
    let state = authenticationReducer(undefined, { type: 'unknown' });
    expect(state).toEqual(authenticationInitialState);
    state = authenticationReducer(state, authenticationActions.restore());
    expect(state.loading).toBeTrue();
    state = authenticationReducer(state, authenticationActions.restored({ account: null }));
    expect(state.initialized).toBeTrue();
    state = authenticationReducer(
      state,
      authenticationActions.submit({ credentials, register: false }),
    );
    expect(state.error).toBeNull();
    state = authenticationReducer(state, authenticationActions.authenticated({ account }));
    expect(state.account).toEqual(account);
    state = authenticationReducer(state, authenticationActions.failed({ error: 'Failed' }));
    expect(state.loading).toBeFalse();
    expect(state.error).toBe('Failed');
    expect(authenticationReducer(state, authenticationActions.loggedOut()).account).toBeNull();
  });
});
