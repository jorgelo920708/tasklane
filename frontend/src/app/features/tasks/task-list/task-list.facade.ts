import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { tasksActions } from '../store/tasks.actions';
import { selectTaskListViewModel } from '../store/tasks.selectors';
import { TaskInput, TaskFilters } from '../models/tasks.models';
@Injectable()
export class TaskListFacade {
  readonly taskListViewModel$ = this.store.select(selectTaskListViewModel);
  constructor(@Inject(Store) private readonly store: Store) {}
  load(filters: TaskFilters = { search: '', status: '' }) {
    this.store.dispatch(tasksActions.listRequested({ filters }));
  }
  save(input: TaskInput, id?: string) {
    this.store.dispatch(tasksActions.saveRequested({ input, id }));
  }
  clearFeedback() {
    this.store.dispatch(tasksActions.clearFeedback());
  }
  delete(id: string) {
    this.store.dispatch(tasksActions.deleteRequested({ id }));
  }
}
