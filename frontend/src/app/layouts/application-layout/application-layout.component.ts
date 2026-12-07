import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { dependencyNames } from '../../core/dependency-names';
import { AuthenticationFacade } from '../../features/authentication/authentication.store';
@Component({
  selector: 'app-application-layout',
  imports: [AsyncPipe, RouterLink, RouterOutlet],
  templateUrl: './application-layout.component.html',
  styleUrl: './application-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationLayoutComponent {
  readonly authenticationViewModel$ = this.authenticationFacade.authenticationViewModel$;
  constructor(
    @Inject(dependencyNames.authenticationFacade)
    private readonly authenticationFacade: AuthenticationFacade,
  ) {}
  logout() {
    this.authenticationFacade.logout();
  }
}
