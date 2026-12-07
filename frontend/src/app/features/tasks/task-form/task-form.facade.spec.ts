import { TestBed } from '@angular/core/testing';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { TaskFormFacade } from './task-form.facade';
import { tasksActions } from '../store/tasks.actions';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('TaskFormFacade', () => {
  let facade: TaskFormFacade;
  let store: MockStore;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TaskFormFacade, provideMockStore({ initialState: { tasks: tasksInitialState } })],
    });
    facade = TestBed.inject(TaskFormFacade);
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
  it('dispatches save', () => {
    facade.save(exampleInput, exampleTask.id);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.saveRequested({ input: exampleInput, id: exampleTask.id }),
    );
  });
  it('dispatches clearFeedback', () => {
    facade.clearFeedback();
    expect(store.dispatch).toHaveBeenCalledWith(tasksActions.clearFeedback());
  });
});
