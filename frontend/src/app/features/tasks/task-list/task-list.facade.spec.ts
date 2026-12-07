import { TestBed } from '@angular/core/testing';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { TaskListFacade } from './task-list.facade';
import { tasksActions } from '../store/tasks.actions';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('TaskListFacade', () => {
  let facade: TaskListFacade;
  let store: MockStore;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TaskListFacade, provideMockStore({ initialState: { tasks: tasksInitialState } })],
    });
    facade = TestBed.inject(TaskListFacade);
    store = TestBed.inject(MockStore);
    spyOn(store, 'dispatch');
  });
  it('exposes the task state', () => {
    const subscription = facade.taskListViewModel$.subscribe((state) =>
      expect(state).toEqual(tasksInitialState),
    );
    subscription.unsubscribe();
  });
  it('dispatches load', () => {
    facade.load();
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.listRequested({ filters: { search: '', status: '' } }),
    );
    facade.load({ search: 'Read', status: 'pending' });
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.listRequested({ filters: { search: 'Read', status: 'pending' } }),
    );
  });
  it('dispatches save', () => {
    facade.save(exampleInput, exampleTask.id);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.saveRequested({ input: exampleInput, id: exampleTask.id }),
    );
  });
  it('clears modal feedback', () => {
    facade.clearFeedback();
    expect(store.dispatch).toHaveBeenCalledWith(tasksActions.clearFeedback());
  });
  it('dispatches delete', () => {
    facade.delete(exampleTask.id);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.deleteRequested({ id: exampleTask.id }),
    );
  });
});
