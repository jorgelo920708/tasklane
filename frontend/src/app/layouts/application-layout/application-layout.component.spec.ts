import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApplicationLayoutComponent } from './application-layout.component';
import { dependencyNames } from '../../core/di/dependency-names';
describe('ApplicationLayoutComponent', () => {
  it('shows the account and logs out', () => {
    const facade = {
      authenticationViewModel$: of({ account: { name: 'Alex' }, loading: false, error: null }),
      logout: jasmine.createSpy('logout'),
    };
    TestBed.configureTestingModule({
      imports: [ApplicationLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: dependencyNames.authenticationFacade, useValue: facade },
      ],
    });
    const fixture = TestBed.createComponent(ApplicationLayoutComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Alex');
    fixture.nativeElement.querySelector('button').click();
    expect(facade.logout).toHaveBeenCalled();
  });
});
