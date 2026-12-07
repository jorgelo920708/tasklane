import { Routes } from '@angular/router';
export const authenticationRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./authentication-form/authentication-form.component').then(
        (module) => module.AuthenticationFormComponent,
      ),
  },
];
