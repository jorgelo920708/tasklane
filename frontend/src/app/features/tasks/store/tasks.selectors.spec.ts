import { selectTaskListViewModel, selectSelectedTask, selectTasks } from './tasks.selectors';
import { tasksInitialState } from './tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('task selectors', () => {
  it('selects the feature, collection, and current detail', () => {
    const state = { ...tasksInitialState, selected: exampleTask };
    expect(selectTasks({ tasks: state })).toBe(state);
    expect(selectTaskListViewModel.projector(state)).toBe(state);
    expect(selectSelectedTask.projector(state)).toEqual(exampleTask);
  });
});
