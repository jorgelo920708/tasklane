import { AuthenticationService } from './authentication.service';
import { AuthenticationFacade } from './authentication.store';
import { dependencyNames } from '../../core/dependency-names';
export const authenticationProviders = [
  { provide: dependencyNames.authenticationService, useClass: AuthenticationService },
  { provide: dependencyNames.authenticationFacade, useClass: AuthenticationFacade },
];
