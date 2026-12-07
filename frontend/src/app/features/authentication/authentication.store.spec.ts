import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Action } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Subject, Observable, defer, of, throwError } from 'rxjs';
import { dependencyNames } from '../../core/dependency-names';
import { AuthenticationService } from './authentication.service';
import { SessionTokenService } from '../../core/session-token.service';
import {
  AuthenticationEffects,
  AuthenticationFacade,
  authenticationActions,
  authenticationInitialState,
  authenticationReducer,
  selectAccount,
} from './authentication.store';
const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
const credentials = { email: account.email, password: 'ValidPassword123!' };
describe('authentication state and facade', () => {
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
    expect(selectAccount.projector(state)).toEqual(account);
    state = authenticationReducer(state, authenticationActions.failed({ error: 'Failed' }));
    expect(state.loading).toBeFalse();
    expect(state.error).toBe('Failed');
    expect(authenticationReducer(state, authenticationActions.loggedOut()).account).toBeNull();
  });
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
describe('AuthenticationEffects', () => {
  let actions: Subject<Action>;
  let service: jasmine.SpyObj<AuthenticationService>;
  let router: jasmine.SpyObj<Router>;
  let effects: AuthenticationEffects;
  let sessionTokenService: SessionTokenService;
  beforeEach(() => {
    actions = new Subject();
    service = jasmine.createSpyObj<AuthenticationService>('AuthenticationService', [
      'restoreSession',
      'authenticate',
      'logout',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        AuthenticationEffects,
        SessionTokenService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: dependencyNames.sessionLockService,
          useValue: { run: (operation: () => Observable<unknown>) => defer(operation) },
        },
        { provide: dependencyNames.sessionTokenService, useExisting: SessionTokenService },
        provideMockActions(() => actions),
        { provide: dependencyNames.authenticationService, useValue: service },
        { provide: Router, useValue: router },
      ],
    });
    effects = TestBed.inject(AuthenticationEffects);
    sessionTokenService = TestBed.inject(SessionTokenService);
    sessionTokenService.clear();
  });
  afterEach(() => {
    actions.complete();
    sessionTokenService.clear();
  });
  it('restores an account and handles absent sessions', () => {
    service.restoreSession.and.returnValues(
      throwError(() => new Error()),
      of(account),
    );
    const results: Action[] = [];
    const subscription = effects.restore$.subscribe((action) => results.push(action));
    actions.next(authenticationActions.restore());
    actions.next(authenticationActions.restore());
    expect(results).toEqual([
      authenticationActions.restored({ account: null }),
      authenticationActions.restored({ account }),
    ]);
    subscription.unsubscribe();
  });
  it('authenticates after a failed request', () => {
    service.authenticate.and.returnValues(
      throwError(() => new Error()),
      of(account),
    );
    const results: Action[] = [];
    const subscription = effects.submit$.subscribe((action) => results.push(action));
    actions.next(authenticationActions.submit({ credentials, register: true }));
    actions.next(authenticationActions.submit({ credentials, register: false }));
    expect(results.map((action) => action.type)).toEqual([
      authenticationActions.failed.type,
      authenticationActions.authenticated.type,
    ]);
    subscription.unsubscribe();
  });
  it('logs out and handles a failure without terminating', () => {
    service.logout.and.returnValues(
      throwError(() => new Error()),
      of(undefined),
    );
    const results: Action[] = [];
    const subscription = effects.logout$.subscribe((action) => results.push(action));
    actions.next(authenticationActions.logout());
    actions.next(authenticationActions.logout());
    expect(results.map((action) => action.type)).toEqual([
      authenticationActions.failed.type,
      authenticationActions.loggedOut.type,
    ]);
    subscription.unsubscribe();
  });
  it('logs out when the current access token is rejected', () => {
    const results: Action[] = [];
    const subscription = effects.sessionExpired$.subscribe((action) => results.push(action));
    sessionTokenService.acceptLogin({
      account,
      accessToken: 'expired-token',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    sessionTokenService.invalidate('expired-token');
    expect(results).toEqual([authenticationActions.loggedOut()]);
    subscription.unsubscribe();
  });
  it('navigates after authentication and logout', () => {
    const first = effects.navigate$.subscribe();
    const second = effects.loggedOut$.subscribe();
    actions.next(authenticationActions.authenticated({ account }));
    actions.next(authenticationActions.loggedOut());
    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    first.unsubscribe();
    second.unsubscribe();
  });
});
