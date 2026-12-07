import { Inject, Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { authenticationActions } from '../../authentication/authentication.store';
import { selectTasks } from './tasks.selectors';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import {
  SchedulerLike,
  catchError,
  timer,
  exhaustMap,
  map,
  of,
  switchMap,
  withLatestFrom,
  takeUntil,
} from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { errorMessage } from '../../../core/error-message';
import { TasksService } from '../tasks.service';
import { tasksActions } from './tasks.actions';
@Injectable()
export class TasksEffects {
  readonly list$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.listRequested),
      switchMap(({ filters }) =>
        timer(200, this.tasksScheduler).pipe(
          switchMap(() => this.tasksService.list(filters)),
          map((items) => tasksActions.listLoaded({ items })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
          takeUntil(
            this.actions$.pipe(
              ofType(
                authenticationActions.logout,
                authenticationActions.loggedOut,
                authenticationActions.authenticated,
              ),
            ),
          ),
        ),
      ),
    ),
  );
  readonly detail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.detailRequested),
      switchMap(({ id }) =>
        this.tasksService.get(id).pipe(
          takeUntil(
            this.actions$.pipe(
              ofType(
                authenticationActions.logout,
                authenticationActions.loggedOut,
                authenticationActions.authenticated,
              ),
            ),
          ),
          map((task) => tasksActions.detailLoaded({ task })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
  readonly save$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.saveRequested),
      exhaustMap(({ input, id }) =>
        this.tasksService.save(input, id).pipe(
          takeUntil(
            this.actions$.pipe(
              ofType(
                authenticationActions.logout,
                authenticationActions.loggedOut,
                authenticationActions.authenticated,
              ),
            ),
          ),
          map((task) => tasksActions.saved({ task })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
  readonly delete$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.deleteRequested),
      exhaustMap(({ id }) =>
        this.tasksService.delete(id).pipe(
          takeUntil(
            this.actions$.pipe(
              ofType(
                authenticationActions.logout,
                authenticationActions.loggedOut,
                authenticationActions.authenticated,
              ),
            ),
          ),
          map(() => tasksActions.deleted({ id })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
  readonly refresh$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.saved, tasksActions.deleted),
      withLatestFrom(this.store.select(selectTasks)),
      map(([, state]) => tasksActions.listRequested({ filters: state.filters })),
    ),
  );
  constructor(
    @Inject(Actions) private readonly actions$: Actions,
    @Inject(Store) private readonly store: Store,
    @Inject(dependencyNames.tasksService) private readonly tasksService: TasksService,
    @Inject(dependencyNames.tasksScheduler) private readonly tasksScheduler: SchedulerLike,
  ) {}
}
