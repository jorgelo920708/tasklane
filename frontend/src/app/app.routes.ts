import { Routes } from '@angular/router';
import { ApplicationLayoutComponent } from './layouts/application-layout/application-layout.component';
import { AuthenticationGuard } from './features/authentication/guards/authentication.guard';
export const routes: Routes = [
  {
    path: '',
    component: ApplicationLayoutComponent,
    children: [
      {
        path: 'login',
        loadChildren: () =>
          import('./features/authentication/authentication.routes').then(
            (module) => module.authenticationRoutes,
          ),
      },
      {
        path: 'register',
        data: { register: true },
        loadChildren: () =>
          import('./features/authentication/authentication.routes').then(
            (module) => module.authenticationRoutes,
          ),
      },
      {
        path: 'tasks',
        canActivate: [AuthenticationGuard],
        loadChildren: () =>
          import('./features/tasks/tasks.routes').then((module) => module.tasksRoutes),
      },
      { path: '', pathMatch: 'full', redirectTo: 'tasks' },
      { path: '**', redirectTo: 'tasks' },
    ],
  },
];
