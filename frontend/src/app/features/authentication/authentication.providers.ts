import { AuthenticationService } from './services/authentication.service';
import { AuthenticationFacade } from './authentication.facade';
import { dependencyNames } from '../../core/di/dependency-names';
export const authenticationProviders = [
  { provide: dependencyNames.authenticationService, useClass: AuthenticationService },
  { provide: dependencyNames.authenticationFacade, useClass: AuthenticationFacade },
];
