import { Routes } from '@angular/router';
export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./task-list/task-list.component').then((module) => module.TaskListComponent),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./task-form/task-form.component').then((module) => module.TaskFormComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./task-form/task-form.component').then((module) => module.TaskFormComponent),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./task-detail/task-detail.component').then((module) => module.TaskDetailComponent),
  },
];
