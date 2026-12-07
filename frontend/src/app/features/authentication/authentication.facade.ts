import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { Credentials } from './models/authentication.models';
import { authenticationActions } from './store/authentication.actions';
import { selectAccount, selectAuthentication } from './store/authentication.selectors';

@Injectable()
export class AuthenticationFacade {
  readonly authenticationViewModel$ = this.store.select(selectAuthentication);
  readonly account$ = this.store.select(selectAccount);

  constructor(@Inject(Store) private readonly store: Store) {}

  restore() {
    this.store.dispatch(authenticationActions.restore());
  }

  submit(credentials: Credentials, register: boolean) {
    this.store.dispatch(authenticationActions.submit({ credentials, register }));
  }

  logout() {
    this.store.dispatch(authenticationActions.logout());
  }
}
