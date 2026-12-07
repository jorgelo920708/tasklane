import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { routes } from './app.routes';
import { RequestInterceptor } from './core/interceptors/request.interceptor';
import { SessionTokenService } from './core/services/session-token.service';
import { SessionLockService } from './core/services/session-lock.service';
import { dependencyNames } from './core/di/dependency-names';
import { authenticationProviders } from './features/authentication/authentication.providers';
import { AuthenticationEffects } from './features/authentication/store/authentication.effects';
import { authenticationReducer } from './features/authentication/store/authentication.reducer';
import { tasksProviders } from './features/tasks/tasks.providers';
import { TasksEffects } from './features/tasks/store/tasks.effects';
import { tasksReducer } from './features/tasks/store/tasks.reducer';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: dependencyNames.sessionLockService, useClass: SessionLockService },
    { provide: dependencyNames.sessionTokenService, useClass: SessionTokenService },
    { provide: HTTP_INTERCEPTORS, useClass: RequestInterceptor, multi: true },
    provideStore({
      authentication: authenticationReducer,
      tasks: tasksReducer,
    }),
    provideEffects(AuthenticationEffects, TasksEffects),
    ...authenticationProviders,
    ...tasksProviders,
  ],
};
