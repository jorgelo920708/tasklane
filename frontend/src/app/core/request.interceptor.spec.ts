import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { RequestInterceptor } from './request.interceptor';
describe('RequestInterceptor', () => {
  let httpClient: HttpClient;
  let requests: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: RequestInterceptor, multi: true },
      ],
    });
    httpClient = TestBed.inject(HttpClient);
    requests = TestBed.inject(HttpTestingController);
  });
  afterEach(() => requests.verify());
  it('protects same-origin API requests', () => {
    httpClient.post('/api/tasks', {}).subscribe();
    const request = requests.expectOne('/api/tasks');
    expect(request.request.headers.get('X-TaskLane-Request')).toBe('1');
    request.flush({});
  });
  it('does not send headers to other URLs', () => {
    httpClient.get('/assets/example').subscribe();
    const request = requests.expectOne('/assets/example');
    expect(request.request.headers.has('X-TaskLane-Request')).toBeFalse();
    request.flush({});
  });
});
