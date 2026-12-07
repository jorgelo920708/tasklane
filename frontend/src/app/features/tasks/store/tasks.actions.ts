import { createActionGroup, props, emptyProps } from '@ngrx/store';
import { TaskItem, TaskInput, TaskFilters } from '../models/tasks.models';
export const tasksActions = createActionGroup({
  source: 'Tasks',
  events: {
    'List Requested': props<{ filters: TaskFilters }>(),
    'List Loaded': props<{ items: TaskItem[] }>(),
    'Detail Requested': props<{ id: string }>(),
    'Detail Loaded': props<{ task: TaskItem }>(),
    'Save Requested': props<{ input: TaskInput; id?: string }>(),
    Saved: props<{ task: TaskItem }>(),
    'Delete Requested': props<{ id: string }>(),
    Deleted: props<{ id: string }>(),
    Failed: props<{ error: string }>(),
    'Clear Feedback': emptyProps(),
    Reset: emptyProps(),
  },
});
