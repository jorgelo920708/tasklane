import { of } from 'rxjs';
import { SessionLockService } from './session-lock.service';

describe('SessionLockService', () => {
  it('uses the operation directly when Web Locks are unavailable', () => {
    const service = new SessionLockService({
      defaultView: { navigator: {} },
    } as unknown as Document);
    service
      .run(() => of('result'))
      .subscribe((value) => {
        expect(value).toBe('result');
      });
  });

  it('serializes browser session operations with the shared Web Lock', (done: DoneFn) => {
    const request = jasmine
      .createSpy('request')
      .and.callFake((_name: string, callback: () => Promise<string>) => callback());
    const service = new SessionLockService({
      defaultView: { navigator: { locks: { request } } },
    } as unknown as Document);
    service
      .run(() => of('locked'))
      .subscribe({
        next: (value) => {
          expect(request).toHaveBeenCalledWith('tasklane-auth-session', jasmine.any(Function));
          expect(value).toBe('locked');
          done();
        },
        error: done.fail,
      });
  });
});
