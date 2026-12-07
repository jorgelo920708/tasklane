import { authenticationActions } from '../../authentication/authentication.store';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Action } from '@ngrx/store';
import { provideMockStore } from '@ngrx/store/testing';
import { tasksInitialState } from './tasks.state';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { dependencyNames } from '../../../core/dependency-names';
import { TasksService } from '../tasks.service';
import { TasksEffects } from './tasks.effects';
import { tasksActions } from './tasks.actions';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('TasksEffects', () => {
  let actions: Subject<Action>;
  let service: jasmine.SpyObj<TasksService>;
  let effects: TasksEffects;
  let scheduler: TestScheduler;
  let router: jasmine.SpyObj<Router>;
  beforeEach(() => {
    actions = new Subject();
    scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    service = jasmine.createSpyObj<TasksService>('TasksService', ['list', 'get', 'save', 'delete']);
    TestBed.configureTestingModule({
      providers: [
        TasksEffects,
        provideMockStore({ initialState: { tasks: tasksInitialState } }),
        provideMockActions(() => actions),
        { provide: dependencyNames.tasksService, useValue: service },
        { provide: dependencyNames.tasksScheduler, useValue: scheduler },
        { provide: Router, useValue: router },
      ],
    });
    effects = TestBed.inject(TasksEffects);
  });
  afterEach(() => actions.complete());
  it('debounces searches and cancels obsolete HTTP work', () => {
    let cancelled = false;
    service.list.and.returnValues(
      new Observable(() => () => {
        cancelled = true;
      }),
      of([exampleTask]),
    );
    const values: { time: number; type: string }[] = [];
    const subscription = effects.list$.subscribe((action) =>
      values.push({ time: scheduler.now(), type: action.type }),
    );
    scheduler.schedule(
      () => actions.next(tasksActions.listRequested({ filters: { search: 'a', status: '' } })),
      0,
    );
    scheduler.schedule(
      () => actions.next(tasksActions.listRequested({ filters: { search: 'ab', status: '' } })),
      50,
    );
    scheduler.schedule(
      () => actions.next(tasksActions.listRequested({ filters: { search: 'abc', status: '' } })),
      300,
    );
    scheduler.flush();
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(cancelled).toBeTrue();
    expect(values).toEqual([{ time: 500, type: tasksActions.listLoaded.type }]);
    subscription.unsubscribe();
  });
  it('continues listening after list errors', () => {
    service.list.and.returnValues(
      throwError(() => new Error()),
      of([]),
    );
    const values: Action[] = [];
    const subscription = effects.list$.subscribe((action) => values.push(action));
    scheduler.schedule(
      () => actions.next(tasksActions.listRequested({ filters: { search: '', status: '' } })),
      0,
    );
    scheduler.schedule(
      () => actions.next(tasksActions.listRequested({ filters: { search: 'x', status: '' } })),
      300,
    );
    scheduler.flush();
    expect(values.map((action) => action.type)).toEqual([
      tasksActions.failed.type,
      tasksActions.listLoaded.type,
    ]);
    subscription.unsubscribe();
  });
  it('loads detail and recovers from detail failure', () => {
    service.get.and.returnValues(
      throwError(() => new Error()),
      of(exampleTask),
    );
    const values: Action[] = [];
    const subscription = effects.detail$.subscribe((action) => values.push(action));
    actions.next(tasksActions.detailRequested({ id: 'missing' }));
    actions.next(tasksActions.detailRequested({ id: exampleTask.id }));
    expect(values.map((action) => action.type)).toEqual([
      tasksActions.failed.type,
      tasksActions.detailLoaded.type,
    ]);
    subscription.unsubscribe();
  });
  it('saves and deletes, reporting failures without terminating', () => {
    service.save.and.returnValues(
      throwError(() => new Error()),
      of(exampleTask),
    );
    service.delete.and.returnValues(
      throwError(() => new Error()),
      of(undefined),
    );
    const saves: Action[] = [];
    const deletes: Action[] = [];
    const first = effects.save$.subscribe((action) => saves.push(action));
    const second = effects.delete$.subscribe((action) => deletes.push(action));
    for (let count = 0; count < 2; count++) {
      actions.next(tasksActions.saveRequested({ input: exampleInput }));
      actions.next(tasksActions.deleteRequested({ id: exampleTask.id }));
    }
    expect(saves.map((action) => action.type)).toEqual([
      tasksActions.failed.type,
      tasksActions.saved.type,
    ]);
    expect(deletes.map((action) => action.type)).toEqual([
      tasksActions.failed.type,
      tasksActions.deleted.type,
    ]);
    first.unsubscribe();
    second.unsubscribe();
  });
  it('ignores duplicate save clicks while a request is pending', () => {
    const response = new Subject<typeof exampleTask>();
    service.save.and.returnValue(response);
    const subscription = effects.save$.subscribe();
    actions.next(tasksActions.saveRequested({ input: exampleInput }));
    actions.next(tasksActions.saveRequested({ input: exampleInput }));
    expect(service.save).toHaveBeenCalledTimes(1);
    response.next(exampleTask);
    response.complete();
    subscription.unsubscribe();
  });
  it('refreshes the current filter after mutations', () => {
    const subscription = effects.refresh$.subscribe((action) =>
      expect(action).toEqual(tasksActions.listRequested({ filters: tasksInitialState.filters })),
    );
    actions.next(tasksActions.saved({ task: exampleTask }));
    subscription.unsubscribe();
  });
  it('cancels an in-flight task request on logout', () => {
    let canceled = false;
    service.get.and.returnValue(
      new Observable(() => () => {
        canceled = true;
      }),
    );
    const subscription = effects.detail$.subscribe();
    actions.next(tasksActions.detailRequested({ id: 'task-1' }));
    actions.next(authenticationActions.logout());
    expect(canceled).toBeTrue();
    subscription.unsubscribe();
  });
  it('returns to tasks after mutations', () => {
    const subscription = effects.navigate$.subscribe();
    actions.next(tasksActions.saved({ task: exampleTask }));
    actions.next(tasksActions.deleted({ id: exampleTask.id }));
    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
    subscription.unsubscribe();
  });
});
