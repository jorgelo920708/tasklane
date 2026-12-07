import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Action } from '@ngrx/store';
import { provideMockActions } from '@ngrx/effects/testing';
import { Subject, Observable, defer, of, throwError } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { SessionTokenService } from '../../../core/services/session-token.service';
import { AuthenticationService } from '../services/authentication.service';
import { authenticationActions } from './authentication.actions';
import { AuthenticationEffects } from './authentication.effects';

const account = { id: '1', name: 'Alex', email: 'alex@example.test' };
const credentials = { email: account.email, password: 'ValidPassword123!' };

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
