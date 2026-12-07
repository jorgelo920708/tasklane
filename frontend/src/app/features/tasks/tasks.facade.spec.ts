import { TestBed } from '@angular/core/testing';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { TasksFacade } from './tasks.facade';
import { tasksActions } from './store/tasks.actions';
import { tasksInitialState } from './store/tasks.state';
import { exampleTask, exampleInput } from './tasks-fixtures.spec';
describe('TasksFacade', () => {
  let facade: TasksFacade;
  let store: MockStore;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TasksFacade, provideMockStore({ initialState: { tasks: tasksInitialState } })],
    });
    facade = TestBed.inject(TasksFacade);
    store = TestBed.inject(MockStore);
    spyOn(store, 'dispatch');
  });
  it('exposes the task state', () => {
    const subscription = facade.tasksViewModel$.subscribe((state) =>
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
  it('requests a task detail', () => {
    facade.detail(exampleTask.id);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.detailRequested({ id: exampleTask.id }),
    );
  });
  it('completes a task and reopens a completed task', () => {
    facade.toggleCompletion(exampleTask);
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.saveRequested({
        input: { ...exampleInput, status: 'completed' },
        id: exampleTask.id,
      }),
    );
    facade.toggleCompletion({ ...exampleTask, status: 'completed', description: null });
    expect(store.dispatch).toHaveBeenCalledWith(
      tasksActions.saveRequested({
        input: { ...exampleInput, description: '', status: 'pending' },
        id: exampleTask.id,
      }),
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
