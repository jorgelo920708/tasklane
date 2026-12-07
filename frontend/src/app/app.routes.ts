import { Routes } from '@angular/router';
import { ApplicationLayoutComponent } from './layouts/application-layout/application-layout.component';
import { AuthenticationGuard } from './features/authentication/authentication.guard';

export const routes: Routes = [
  {
    path: '',
    component: ApplicationLayoutComponent,
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/authentication/authentication-form/authentication-form.component').then(
            (module) => module.AuthenticationFormComponent,
          ),
      },
      {
        path: 'register',
        data: { register: true },
        loadComponent: () =>
          import('./features/authentication/authentication-form/authentication-form.component').then(
            (module) => module.AuthenticationFormComponent,
          ),
      },
      {
        path: 'tasks',
        canActivate: [AuthenticationGuard],
        loadComponent: () =>
          import('./features/tasks/task-list/task-list.component').then(
            (module) => module.TaskListComponent,
          ),
      },
      { path: '', pathMatch: 'full', redirectTo: 'tasks' },
      { path: '**', redirectTo: 'tasks' },
    ],
  },
];
