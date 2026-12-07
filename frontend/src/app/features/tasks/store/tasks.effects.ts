import { Inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { authenticationActions } from '../../authentication/authentication.store';
import { selectTasks } from './tasks.selectors';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import {
  SchedulerLike,
  catchError,
  debounceTime,
  exhaustMap,
  map,
  of,
  switchMap,
  withLatestFrom,
  tap,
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
      debounceTime(200, this.tasksScheduler),
      switchMap(({ filters }) =>
        this.tasksService.list(filters).pipe(
          takeUntil(this.actions$.pipe(ofType(authenticationActions.logout))),
          map((items) => tasksActions.listLoaded({ items })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
  readonly detail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(tasksActions.detailRequested),
      switchMap(({ id }) =>
        this.tasksService.get(id).pipe(
          takeUntil(this.actions$.pipe(ofType(authenticationActions.logout))),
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
          takeUntil(this.actions$.pipe(ofType(authenticationActions.logout))),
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
          takeUntil(this.actions$.pipe(ofType(authenticationActions.logout))),
          map(() => tasksActions.deleted({ id })),
          catchError((error) => of(tasksActions.failed({ error: errorMessage(error) }))),
        ),
      ),
    ),
  );
  readonly navigate$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(tasksActions.saved, tasksActions.deleted),
        tap(() => void this.router.navigate(['/tasks'])),
      ),
    { dispatch: false },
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
    @Inject(Router) private readonly router: Router,
    @Inject(dependencyNames.tasksScheduler) private readonly tasksScheduler: SchedulerLike,
  ) {}
}
