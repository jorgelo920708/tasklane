import { selectAccount } from './authentication.selectors';
import { authenticationInitialState } from './authentication.state';

describe('authentication selectors', () => {
  it('selects the current account', () => {
    const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
    expect(selectAccount.projector(authenticationInitialState)).toBeNull();
    expect(selectAccount.projector({ ...authenticationInitialState, account })).toEqual(account);
  });
});
