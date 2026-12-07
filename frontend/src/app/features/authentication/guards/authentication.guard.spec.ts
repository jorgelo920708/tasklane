import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { AuthenticationGuard } from './authentication.guard';
import { authenticationInitialState } from '../store/authentication.state';
describe('AuthenticationGuard', () => {
  it('restores an uninitialized session and waits for a result', () => {
    const facade = {
      restore: jasmine.createSpy('restore'),
      authenticationViewModel$: of(authenticationInitialState, {
        ...authenticationInitialState,
        initialized: true,
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: dependencyNames.authenticationFacade, useValue: facade },
      ],
    });
    const guard = TestBed.inject(AuthenticationGuard);
    const subscription = guard
      .canActivate()
      .subscribe((result) => expect(result.toString()).toBe('/login'));
    expect(facade.restore).toHaveBeenCalled();
    subscription.unsubscribe();
  });
  it('allows authenticated sessions without restoration', () => {
    const facade = {
      restore: jasmine.createSpy('restore'),
      authenticationViewModel$: of({
        ...authenticationInitialState,
        initialized: true,
        account: { id: '1', name: 'Alex', email: 'alex@example.test' },
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: dependencyNames.authenticationFacade, useValue: facade },
        { provide: Router, useValue: {} },
      ],
    });
    const subscription = TestBed.inject(AuthenticationGuard)
      .canActivate()
      .subscribe((result) => expect(result).toBeTrue());
    expect(facade.restore).not.toHaveBeenCalled();
    subscription.unsubscribe();
  });
});
