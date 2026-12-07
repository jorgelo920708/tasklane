import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { tasksActions } from '../store/tasks.actions';
import { selectTaskListViewModel } from '../store/tasks.selectors';
import { TaskInput } from '../models/tasks.models';
@Injectable()
export class TaskFormFacade {
  readonly taskListViewModel$ = this.store.select(selectTaskListViewModel);
  constructor(@Inject(Store) private readonly store: Store) {}
  detail(id: string) {
    this.store.dispatch(tasksActions.detailRequested({ id }));
  }
  save(input: TaskInput, id?: string) {
    this.store.dispatch(tasksActions.saveRequested({ input, id }));
  }
  clearFeedback() {
    this.store.dispatch(tasksActions.clearFeedback());
  }
}
