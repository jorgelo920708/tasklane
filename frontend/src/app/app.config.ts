import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideStore, Action } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { routes } from './app.routes';
import { RequestInterceptor } from './core/request.interceptor';
import { authenticationProviders } from './features/authentication/authentication.providers';
import {
  AuthenticationEffects,
  authenticationReducer,
  authenticationActions,
} from './features/authentication/authentication.store';
import { tasksProviders } from './features/tasks/tasks.providers';
import { TasksEffects } from './features/tasks/store/tasks.effects';
import { TasksState } from './features/tasks/store/tasks.state';
import { tasksReducer } from './features/tasks/store/tasks.reducer';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: RequestInterceptor, multi: true },
    provideStore({
      authentication: authenticationReducer,
      tasks: (state: TasksState | undefined, action: Action) =>
        tasksReducer(
          action.type === authenticationActions.loggedOut.type ||
            action.type === authenticationActions.authenticated.type
            ? undefined
            : state,
          action,
        ),
    }),
    provideEffects(AuthenticationEffects, TasksEffects),
    ...authenticationProviders,
    ...tasksProviders,
  ],
};
