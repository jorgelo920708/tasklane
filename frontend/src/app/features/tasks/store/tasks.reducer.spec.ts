import { tasksReducer } from './tasks.reducer';
import { tasksActions } from './tasks.actions';
import { tasksInitialState } from './tasks.state';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('tasksReducer', () => {
  it('preserves unknown actions', () =>
    expect(tasksReducer(undefined, { type: 'unknown' })).toEqual(tasksInitialState));
  it('loads list and details without mutating prior state', () => {
    const loading = tasksReducer(
      tasksInitialState,
      tasksActions.listRequested({ filters: { search: 'x', status: 'pending' } }),
    );
    expect(loading.loading).toBeTrue();
    expect(tasksInitialState.loading).toBeFalse();
    expect(tasksReducer(loading, tasksActions.listLoaded({ items: [exampleTask] })).items).toEqual([
      exampleTask,
    ]);
    expect(tasksReducer(loading, tasksActions.detailRequested({ id: '1' })).selected).toBeNull();
    expect(
      tasksReducer(loading, tasksActions.detailLoaded({ task: exampleTask })).selected,
    ).toEqual(exampleTask);
  });
  it('inserts and replaces saved tasks', () => {
    let state = tasksReducer(
      tasksInitialState,
      tasksActions.saveRequested({ input: exampleInput }),
    );
    expect(state.saving).toBeTrue();
    state = tasksReducer(state, tasksActions.saved({ task: exampleTask }));
    expect(state.items.length).toBe(1);
    state = tasksReducer(state, tasksActions.saved({ task: { ...exampleTask, title: 'Changed' } }));
    expect(state.items[0]?.title).toBe('Changed');
    expect(state.items.length).toBe(1);
  });
  it('deletes only the chosen item and clears matching selection', () => {
    const other = { ...exampleTask, id: 'other' };
    const state = { ...tasksInitialState, items: [exampleTask, other], selected: exampleTask };
    expect(tasksReducer(state, tasksActions.deleted({ id: exampleTask.id })).selected).toBeNull();
    expect(tasksReducer(state, tasksActions.deleted({ id: 'other' })).selected).toEqual(
      exampleTask,
    );
    expect(tasksReducer(state, tasksActions.deleted({ id: exampleTask.id })).items).toEqual([
      other,
    ]);
    expect(tasksReducer(state, tasksActions.deleteRequested({ id: 'other' })).saving).toBeTrue();
  });
  it('recovers from failure and clears feedback', () => {
    const state = tasksReducer(
      { ...tasksInitialState, loading: true, saving: true },
      tasksActions.failed({ error: 'Offline' }),
    );
    expect(state.loading || state.saving).toBeFalse();
    expect(state.error).toBe('Offline');
    expect(tasksReducer(state, tasksActions.clearFeedback()).error).toBeNull();
    expect(tasksReducer(state, tasksActions.reset())).toEqual(tasksInitialState);
  });
});
