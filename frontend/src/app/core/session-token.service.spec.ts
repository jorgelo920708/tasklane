import { TestBed } from '@angular/core/testing';
import { SessionTokenService } from './session-token.service';

describe('SessionTokenService', () => {
  let service: SessionTokenService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SessionTokenService] });
    service = TestBed.inject(SessionTokenService);
    service.clear();
  });

  afterEach(() => service.clear());

  it('stores and removes the token for the current browser session', () => {
    expect(service.getAccessToken()).toBeNull();
    service.setAccessToken('test-token');
    expect(service.getAccessToken()).toBe('test-token');
    service.clear();
    expect(service.getAccessToken()).toBeNull();
  });

  it('invalidates only the current token', () => {
    const invalidated = jasmine.createSpy('invalidated');
    const subscription = service.accessTokenInvalidated$.subscribe(invalidated);
    service.setAccessToken('current-token');
    service.invalidate('old-token');
    expect(service.getAccessToken()).toBe('current-token');
    expect(invalidated).not.toHaveBeenCalled();
    service.invalidate('current-token');
    expect(service.getAccessToken()).toBeNull();
    expect(invalidated).toHaveBeenCalledTimes(1);
    subscription.unsubscribe();
  });
});
