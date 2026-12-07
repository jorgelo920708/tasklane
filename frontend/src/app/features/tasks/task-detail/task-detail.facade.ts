import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { tasksActions } from '../store/tasks.actions';
import { selectTaskListViewModel } from '../store/tasks.selectors';

@Injectable()
export class TaskDetailFacade {
  readonly taskListViewModel$ = this.store.select(selectTaskListViewModel);
  constructor(@Inject(Store) private readonly store: Store) {}
  detail(id: string) {
    this.store.dispatch(tasksActions.detailRequested({ id }));
  }
}
