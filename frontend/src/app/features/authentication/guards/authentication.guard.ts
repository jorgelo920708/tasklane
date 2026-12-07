import { Inject, Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { filter, map, take, tap } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { AuthenticationFacade } from '../authentication.facade';
@Injectable({ providedIn: 'root' })
export class AuthenticationGuard implements CanActivate {
  constructor(
    @Inject(dependencyNames.authenticationFacade)
    private readonly authenticationFacade: AuthenticationFacade,
    @Inject(Router) private readonly router: Router,
  ) {}
  canActivate() {
    return this.authenticationFacade.authenticationViewModel$.pipe(
      tap((state) => {
        if (!state.initialized && !state.loading) this.authenticationFacade.restore();
      }),
      filter((state) => state.initialized),
      take(1),
      map((state) => (state.account ? true : this.router.createUrlTree(['/login']))),
    );
  }
}
