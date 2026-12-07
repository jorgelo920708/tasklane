import { createReducer, on } from '@ngrx/store';
import { authenticationActions } from '../../authentication/store/authentication.actions';
import { tasksActions } from './tasks.actions';
import { tasksInitialState } from './tasks.state';
import { translate } from '../../../core/languages/translate';

export const tasksReducer = createReducer(
  tasksInitialState,
  on(tasksActions.listRequested, (state, { filters }) => ({
    ...state,
    filters,
    loading: true,
    error: null,
  })),
  on(tasksActions.detailRequested, (state) => ({
    ...state,
    selected: null,
    loading: true,
    error: null,
    success: null,
  })),
  on(tasksActions.listLoaded, (state, { items }) => ({ ...state, items, loading: false })),
  on(tasksActions.detailLoaded, (state, { task }) => ({
    ...state,
    selected: task,
    loading: false,
  })),
  on(tasksActions.saveRequested, tasksActions.deleteRequested, (state) => ({
    ...state,
    saving: true,
    error: null,
    success: null,
  })),
  on(tasksActions.saved, (state, { task }) => ({
    ...state,
    selected: task,
    items: state.items.some((item) => item.id === task.id)
      ? state.items.map((item) => (item.id === task.id ? task : item))
      : [...state.items, task],
    saving: false,
    success: translate('tasks.feedback.saved'),
  })),
  on(tasksActions.deleted, (state, { id }) => ({
    ...state,
    items: state.items.filter((item) => item.id !== id),
    selected: state.selected?.id === id ? null : state.selected,
    saving: false,
    success: translate('tasks.feedback.deleted'),
  })),
  on(tasksActions.failed, (state, { error }) => ({
    ...state,
    loading: false,
    saving: false,
    error,
  })),
  on(tasksActions.clearFeedback, (state) => ({ ...state, error: null, success: null })),
  on(
    tasksActions.reset,
    authenticationActions.loggedOut,
    authenticationActions.authenticated,
    () => tasksInitialState,
  ),
);
