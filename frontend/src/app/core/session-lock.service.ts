import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Observable, defer, firstValueFrom, from } from 'rxjs';

@Injectable()
export class SessionLockService {
  constructor(@Inject(DOCUMENT) private readonly document: Document) {}

  run<T>(operation: () => Observable<T>): Observable<T> {
    return defer(() => {
      // Serialize cookie-changing requests across tabs when Web Locks are available.
      const locks = this.document.defaultView?.navigator.locks;
      return locks
        ? from(locks.request('tasklane-auth-session', () => firstValueFrom(operation())))
        : operation();
    });
  }
}
