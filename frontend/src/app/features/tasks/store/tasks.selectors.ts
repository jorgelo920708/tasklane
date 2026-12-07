import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TasksState } from './tasks.state';
export const selectTasks = createFeatureSelector<TasksState>('tasks');
export const selectTaskListViewModel = createSelector(selectTasks, (state) => state);
export const selectSelectedTask = createSelector(selectTasks, (state) => state.selected);
