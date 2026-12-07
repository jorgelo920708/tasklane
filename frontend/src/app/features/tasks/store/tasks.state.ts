import { TaskFilters, TaskItem } from '../models/tasks.models';
export interface TasksState {
  items: TaskItem[];
  selected: TaskItem | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  success: string | null;
  filters: TaskFilters;
}
export const tasksInitialState: TasksState = {
  items: [],
  selected: null,
  loading: false,
  saving: false,
  error: null,
  success: null,
  filters: { search: '', status: '' },
};
