import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { tasksActions } from './store/tasks.actions';
import { selectTasksViewModel } from './store/tasks.selectors';
import { TaskFilters, TaskInput, TaskItem } from './tasks.models';

@Injectable()
export class TasksFacade {
  readonly tasksViewModel$ = this.store.select(selectTasksViewModel);

  constructor(@Inject(Store) private readonly store: Store) {}

  load(filters: TaskFilters = { search: '', status: '' }): void {
    this.store.dispatch(tasksActions.listRequested({ filters }));
  }

  detail(id: string): void {
    this.store.dispatch(tasksActions.detailRequested({ id }));
  }

  save(input: TaskInput, id?: string): void {
    this.store.dispatch(tasksActions.saveRequested({ input, id }));
  }

  toggleCompletion(task: TaskItem): void {
    this.save(
      {
        title: task.title,
        description: task.description ?? '',
        dueDate: task.dueDate,
        status: task.status === 'completed' ? 'pending' : 'completed',
      },
      task.id,
    );
  }

  clearFeedback(): void {
    this.store.dispatch(tasksActions.clearFeedback());
  }

  delete(id: string): void {
    this.store.dispatch(tasksActions.deleteRequested({ id }));
  }
}
