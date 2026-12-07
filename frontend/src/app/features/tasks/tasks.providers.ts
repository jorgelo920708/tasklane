import { asyncScheduler } from 'rxjs';
import { dependencyNames } from '../../core/di/dependency-names';
import { TasksService } from './tasks.service';
import { TasksFacade } from './tasks.facade';
export const tasksProviders = [
  { provide: dependencyNames.tasksService, useClass: TasksService },
  { provide: dependencyNames.tasksFacade, useClass: TasksFacade },
  { provide: dependencyNames.tasksScheduler, useValue: asyncScheduler },
];
