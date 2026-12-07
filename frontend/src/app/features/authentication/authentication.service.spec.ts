import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthenticationService } from './authentication.service';
describe('AuthenticationService', () => {
  let service: AuthenticationService;
  let requests: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthenticationService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthenticationService);
    requests = TestBed.inject(HttpTestingController);
  });
  afterEach(() => requests.verify());
  it('uses the account endpoints', () => {
    service.me().subscribe();
    requests.expectOne('/api/accounts/me').flush({});
    for (const register of [false, true]) {
      service.authenticate({ email: 'a@b.test', password: 'password' }, register).subscribe();
      requests.expectOne('/api/accounts/' + (register ? 'register' : 'login')).flush({});
    }
    service.logout().subscribe();
    requests.expectOne('/api/accounts/logout').flush(null);
  });
});
