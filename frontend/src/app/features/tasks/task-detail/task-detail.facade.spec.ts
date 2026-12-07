import { TestBed } from '@angular/core/testing';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { TaskDetailFacade } from './task-detail.facade';
import { tasksActions } from '../store/tasks.actions';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('TaskDetailFacade', () => {
  let facade: TaskDetailFacade;
  let store: MockStore;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TaskDetailFacade,
        provideMockStore({ initialState: { tasks: tasksInitialState } }),
      ],
    });
    facade = TestBed.inject(TaskDetailFacade);
    store = TestBed.inject(MockStore);
    spyOn(store, 'dispatch');
  });
  it('exposes the task state', () => {
    const subscription = facade.taskListViewModel$.subscribe((state) =>
      expect(state).toEqual(tasksInitialState),
    );
    subscription.unsubscribe();
  });
  it('dispatches detail', () => {
    facade.detail(exampleTask.id);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.detailRequested({ id: exampleTask.id }),
    );
  });
});
