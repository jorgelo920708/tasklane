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
      if (!locks) return operation();
      // Web Locks resolves with the awaited callback result, not the callback's Promise.
      const result = locks.request('tasklane-auth-session', () => firstValueFrom(operation()));
      return from(result as Promise<T>);
    });
  }
}
