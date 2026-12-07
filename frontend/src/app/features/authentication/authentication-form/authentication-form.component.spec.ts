import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { AuthenticationFormComponent } from './authentication-form.component';
import { authenticationInitialState } from '../store/authentication.state';
describe('AuthenticationFormComponent', () => {
  for (const register of [false, true])
    it('validates and submits ' + (register ? 'registration' : 'login'), () => {
      const facade = {
        authenticationViewModel$: of(authenticationInitialState),
        submit: jasmine.createSpy('submit'),
      };
      TestBed.configureTestingModule({
        imports: [AuthenticationFormComponent],
        providers: [
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { snapshot: { data: { register } } } },
          { provide: dependencyNames.authenticationFacade, useValue: facade },
        ],
      });
      const fixture = TestBed.createComponent(AuthenticationFormComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      component.submit();
      expect(facade.submit).not.toHaveBeenCalled();
      component.form.setValue({
        name: 'Alex',
        email: 'alex@example.test',
        password: 'ValidPassword123!',
      });
      component.submit();
      expect(facade.submit).toHaveBeenCalledWith(component.form.getRawValue(), register);
    });
});
