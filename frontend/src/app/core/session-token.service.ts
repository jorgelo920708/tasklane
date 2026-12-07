import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable()
export class SessionTokenService {
  private readonly storageKey = 'tasklane_access_token';
  private readonly invalidated = new Subject<void>();
  readonly accessTokenInvalidated$ = this.invalidated.asObservable();

  constructor(@Inject(DOCUMENT) private readonly document: Document) {}

  getAccessToken(): string | null {
    return this.document.defaultView?.sessionStorage.getItem(this.storageKey) ?? null;
  }

  setAccessToken(accessToken: string): void {
    this.document.defaultView?.sessionStorage.setItem(this.storageKey, accessToken);
  }

  clear(): void {
    this.document.defaultView?.sessionStorage.removeItem(this.storageKey);
  }

  invalidate(expectedToken: string): void {
    if (this.getAccessToken() !== expectedToken) return;
    this.clear();
    this.invalidated.next();
  }
}
