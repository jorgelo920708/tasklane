import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { of } from 'rxjs';
import { SessionLockService } from './session-lock.service';

describe('SessionLockService', () => {
  it('uses the operation directly when Web Locks are unavailable', () => {
    TestBed.configureTestingModule({
      providers: [
        SessionLockService,
        { provide: DOCUMENT, useValue: { defaultView: { navigator: {} } } },
      ],
    });
    TestBed.inject(SessionLockService).run(() => of('result')).subscribe((value) => {
      expect(value).toBe('result');
    });
  });

  it('serializes browser session operations with the shared Web Lock', fakeAsync(() => {
    const request = jasmine.createSpy('request').and.callFake(
      (_name: string, callback: () => Promise<string>) => callback(),
    );
    TestBed.configureTestingModule({
      providers: [
        SessionLockService,
        { provide: DOCUMENT, useValue: { defaultView: { navigator: { locks: { request } } } } },
      ],
    });
    let result = '';
    TestBed.inject(SessionLockService).run(() => of('locked')).subscribe((value) => {
      result = value;
    });
    flushMicrotasks();
    expect(request).toHaveBeenCalledWith('tasklane-auth-session', jasmine.any(Function));
    expect(result).toBe('locked');
  }));
});
