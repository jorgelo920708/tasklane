import { TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { AuthenticationFacade } from './authentication.facade';
import { authenticationActions } from './store/authentication.actions';
import { authenticationInitialState } from './store/authentication.state';

const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
const credentials = { email: account.email, password: 'ValidPassword123!' };

describe('AuthenticationFacade', () => {
  it('exposes state and dispatches user events', () => {
    TestBed.configureTestingModule({
      providers: [
        AuthenticationFacade,
        provideMockStore({
          initialState: { authentication: { ...authenticationInitialState, account } },
        }),
      ],
    });
    const facade = TestBed.inject(AuthenticationFacade);
    const store = TestBed.inject(MockStore);
    spyOn(store, 'dispatch');
    const first = facade.account$.subscribe((value) => expect(value).toEqual(account));
    const second = facade.authenticationViewModel$.subscribe((value) =>
      expect(value.account).toEqual(account),
    );
    facade.restore();
    facade.submit(credentials, true);
    facade.logout();
    expect(store.dispatch).toHaveBeenCalledWith(authenticationActions.restore());
    expect(store.dispatch).toHaveBeenCalledWith(
      authenticationActions.submit({ credentials, register: true }),
    );
    expect(store.dispatch).toHaveBeenCalledWith(authenticationActions.logout());
    first.unsubscribe();
    second.unsubscribe();
  });
});
