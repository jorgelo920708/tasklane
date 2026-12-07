import { filter, map, startWith, distinctUntilChanged } from 'rxjs';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { dependencyNames } from '../../core/di/dependency-names';
import { AuthenticationFacade } from '../../features/authentication/authentication.facade';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-application-layout',
  imports: [AsyncPipe, RouterLink, RouterOutlet, TranslatePipe],
  templateUrl: './application-layout.component.html',
  styleUrl: './application-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationLayoutComponent {
  readonly authenticationPage$ = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    startWith(null),
    map(() => this.router.url.startsWith('/login') || this.router.url.startsWith('/register')),
    distinctUntilChanged(),
  );
  readonly authenticationViewModel$ = this.authenticationFacade.authenticationViewModel$;
  constructor(
    @Inject(Router) private readonly router: Router,
    @Inject(dependencyNames.authenticationFacade)
    private readonly authenticationFacade: AuthenticationFacade,
  ) {}
  logout() {
    this.authenticationFacade.logout();
  }
}
