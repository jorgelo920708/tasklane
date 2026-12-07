import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskListComponent } from './task-list.component';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('TaskListComponent', () => {
  const facade = {
    taskListViewModel$: of({ ...tasksInitialState, items: [exampleTask] }),
    load: jasmine.createSpy('load'),
    save: jasmine.createSpy('save'),
    delete: jasmine.createSpy('delete'),
  };
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [provideRouter([]), { provide: dependencyNames.taskListFacade, useValue: facade }],
    });
    facade.load.calls.reset();
    facade.delete.calls.reset();
  });
  it('renders task data and requests a list', () => {
    const fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(exampleTask.title);
    expect(fixture.nativeElement.textContent).toContain('2024-02-29');
    expect(facade.load).toHaveBeenCalled();
  });
  it('filters, completes, and reopens tasks', () => {
    const fixture = TestBed.createComponent(TaskListComponent);
    const component = fixture.componentInstance;
    component.filters.setValue({ search: 'Read', status: 'pending' });
    component.search();
    expect(facade.load).toHaveBeenCalledWith({ search: 'Read', status: 'pending' });
    component.changeStatus(exampleTask);
    expect(facade.save.calls.mostRecent().args[0].status).toBe('completed');
    component.changeStatus({ ...exampleTask, status: 'completed', description: null });
    expect(facade.save.calls.mostRecent().args[0].status).toBe('pending');
  });
  it('preserves canceled deletion and deletes only after confirmation', async () => {
    const fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.confirmDelete();
    expect(facade.delete).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('button.danger').click();
    await fixture.whenStable();
    fixture.detectChanges();
    const cancelButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.confirmation .secondary',
    );
    expect(cancelButton).not.toBeNull();
    cancelButton.click();
    expect(component.pendingDeletion).toBeNull();
    expect(facade.delete).not.toHaveBeenCalled();
    component.pendingDeletion = exampleTask;
    component.confirmDelete();
    expect(facade.delete).toHaveBeenCalledWith(exampleTask.id);
  });
});
