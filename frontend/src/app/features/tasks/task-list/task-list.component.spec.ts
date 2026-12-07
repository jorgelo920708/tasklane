import { TestBed } from '@angular/core/testing';
import { Subject, startWith } from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskListComponent } from './task-list.component';
import { tasksInitialState, TasksState } from '../store/tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('TaskListComponent', () => {
  function setup(initial: Partial<TasksState> = {}) {
    const changes = new Subject<TasksState>();
    const state = { ...tasksInitialState, items: [exampleTask], ...initial };
    const taskListViewModel$ = changes.pipe(startWith(state));
    const facade = {
      taskListViewModel$,
      load: jasmine.createSpy('load'),
      save: jasmine.createSpy('save'),
      delete: jasmine.createSpy('delete'),
      clearFeedback: jasmine.createSpy('clearFeedback'),
    };
    const formFacade = {
      taskListViewModel$,
      save: jasmine.createSpy('form save'),
      clearFeedback: jasmine.createSpy('clear form'),
    };
    const detailFacade = { taskListViewModel$, detail: jasmine.createSpy('detail') };
    TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [
        { provide: dependencyNames.taskListFacade, useValue: facade },
        { provide: dependencyNames.taskFormFacade, useValue: formFacade },
        { provide: dependencyNames.taskDetailFacade, useValue: detailFacade },
      ],
    });
    const fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();
    return { fixture, facade, changes, state };
  }
  it('renders tasks and applies filters without a page change', () => {
    const { fixture, facade } = setup();
    expect(fixture.nativeElement.textContent).toContain(exampleTask.title);
    expect(facade.load).toHaveBeenCalled();
    fixture.componentInstance.filters.setValue({ search: 'Read', status: 'pending' });
    fixture.componentInstance.search();
    expect(facade.load).toHaveBeenCalledWith({ search: 'Read', status: 'pending' });
  });
  it('completes and reopens tasks', () => {
    const { fixture, facade } = setup();
    fixture.componentInstance.changeStatus(exampleTask);
    expect(facade.save.calls.mostRecent().args[0].status).toBe('completed');
    fixture.componentInstance.changeStatus({
      ...exampleTask,
      status: 'completed',
      description: null,
    });
    expect(facade.save.calls.mostRecent().args[0].status).toBe('pending');
  });
  it('opens creation and closes only after a successful save', async () => {
    const { fixture, changes, state } = setup();
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'));
    buttons.find((button) => button.textContent?.trim() === 'Create task')?.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('dialog[open]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#title')).not.toBeNull();
    changes.next({ ...state, error: 'Network failed', saving: false });
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBe('create');
    changes.next({ ...state, success: 'Task saved.' });
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBeNull();
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    changes.complete();
  });
  it('cancels deletion without dispatching and keeps confirmation open until success', async () => {
    const { fixture, facade } = setup();
    fixture.componentInstance.confirmDelete();
    expect(facade.delete).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('summary').click();
    await fixture.whenStable();
    const buttons = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('details button'),
    );
    buttons.find((button) => button.textContent?.trim() === 'Delete')?.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('dialog h2').textContent).toContain('Delete task?');
    const cancel = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('dialog button'),
    ).find((button) => button.textContent?.trim() === 'Cancel');
    cancel?.click();
    expect(fixture.componentInstance.modalMode).toBeNull();
    expect(facade.delete).not.toHaveBeenCalled();
    fixture.componentInstance.openModal('delete', exampleTask);
    fixture.componentInstance.confirmDelete();
    expect(facade.delete).toHaveBeenCalledWith(exampleTask.id);
    expect(fixture.componentInstance.modalMode).toBe('delete');
  });
  it('opens detail and edit dialogs from task controls', async () => {
    const { fixture } = setup({ selected: exampleTask });
    fixture.nativeElement.querySelector('.task-list__title').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBe('detail');
    expect(fixture.nativeElement.querySelector('app-task-detail')).not.toBeNull();
    const edit = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('dialog button'),
    ).find((button) => button.textContent?.trim() === 'Edit task');
    edit?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBe('edit');
    expect(fixture.nativeElement.querySelector('#title').value).toBe(exampleTask.title);
    fixture.nativeElement.querySelector('dialog .icon-button').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBeNull();
  });
  it('shows loading, empty, and retry states', async () => {
    const { fixture, changes, state, facade } = setup({ loading: true, items: [] });
    expect(fixture.nativeElement.textContent).toContain('Loading tasks');
    changes.next({ ...state, loading: false, error: 'Offline' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Offline');
    Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Try again')
      ?.click();
    expect(facade.load).toHaveBeenCalledTimes(2);
    changes.next({ ...state, loading: false, error: null });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No tasks found');
    changes.complete();
  });
  it('waits for a confirmed update before showing a completed checkbox', async () => {
    const { fixture, facade, changes, state } = setup();
    const checkbox: HTMLInputElement = fixture.nativeElement.querySelector('input[type=checkbox]');
    checkbox.click();
    expect(facade.save).toHaveBeenCalled();
    expect(checkbox.checked).toBeFalse();
    changes.next({ ...state, error: 'Offline' });
    await fixture.whenStable();
    expect(checkbox.checked).toBeFalse();
    changes.next({ ...state, items: [{ ...exampleTask, status: 'completed' }], error: null });
    await fixture.whenStable();
    expect(checkbox.checked).toBeTrue();
    expect(checkbox.getAttribute('aria-label')).toBe('Reopen ' + exampleTask.title);
    changes.complete();
  });
  it('clears filters and omits empty descriptions', () => {
    const { fixture, facade } = setup({ items: [{ ...exampleTask, description: null }] });
    expect(fixture.nativeElement.textContent).not.toContain('No description');
    fixture.componentInstance.filters.setValue({ search: 'Read', status: 'completed' });
    fixture.componentInstance.clearFilters();
    expect(fixture.componentInstance.filters.getRawValue()).toEqual({ search: '', status: '' });
    expect(facade.load).toHaveBeenCalledWith({ search: '', status: '' });
  });
  it('closes row actions with Escape and outside clicks and restores the summary before a modal', async () => {
    const { fixture } = setup();
    const menu: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    const summary: HTMLElement = menu.querySelector('summary')!;
    summary.click();
    await fixture.whenStable();
    expect(menu.open).toBeTrue();
    summary.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(menu.open).toBeFalse();
    expect(document.activeElement).toBe(summary);
    summary.click();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('h1').click();
    expect(menu.open).toBeFalse();
    summary.click();
    await fixture.whenStable();
    const edit: HTMLButtonElement = menu.querySelector('button')!;
    edit.focus();
    edit.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.modalMode).toBe('edit');
    expect(menu.open).toBeFalse();
  });
  it('keeps existing rows visible during a refresh and closes other disclosures', async () => {
    const other = { ...exampleTask, id: 'other', title: 'Other task' };
    const { fixture, changes, state } = setup({ items: [exampleTask, other] });
    const menus = Array.from<HTMLDetailsElement>(fixture.nativeElement.querySelectorAll('details'));
    menus[0]!.open = true;
    menus[1]!.open = true;
    menus[1]!.dispatchEvent(new Event('toggle'));
    expect(menus[0]!.open).toBeFalse();
    expect(menus[1]!.open).toBeTrue();
    fixture.componentInstance.dismissOtherActionMenus(new Event('click'));
    expect(menus[1]!.open).toBeFalse();
    fixture.componentInstance.onActionsToggle(new Event('toggle'));
    changes.next({ ...state, loading: true });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    expect(fixture.nativeElement.querySelector('table').getAttribute('aria-busy')).toBe('true');
    changes.complete();
  });
});
