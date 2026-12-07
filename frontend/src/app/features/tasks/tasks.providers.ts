import { asyncScheduler } from 'rxjs';
import { dependencyNames } from '../../core/di/dependency-names';
import { TasksService } from './services/tasks.service';
import { TaskListFacade } from './task-list/task-list.facade';
import { TaskDetailFacade } from './task-detail/task-detail.facade';
import { TaskFormFacade } from './task-form/task-form.facade';
export const tasksProviders = [
  { provide: dependencyNames.tasksService, useClass: TasksService },
  { provide: dependencyNames.taskListFacade, useClass: TaskListFacade },
  { provide: dependencyNames.taskDetailFacade, useClass: TaskDetailFacade },
  { provide: dependencyNames.taskFormFacade, useClass: TaskFormFacade },
  { provide: dependencyNames.tasksScheduler, useValue: asyncScheduler },
];
