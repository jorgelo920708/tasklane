import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { TaskDetailComponent } from './task-detail.component';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('TaskDetailComponent', () => {
  it('loads the modal details, retries, and emits edit/close events', () => {
    const facade = {
      tasksViewModel$: of({ ...tasksInitialState, selected: exampleTask }),
      detail: jasmine.createSpy('detail'),
    };
    TestBed.configureTestingModule({
      imports: [TaskDetailComponent],
      providers: [{ provide: dependencyNames.tasksFacade, useValue: facade }],
    });
    const fixture = TestBed.createComponent(TaskDetailComponent);
    fixture.componentRef.setInput('taskId', exampleTask.id);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Notes');
    expect(fixture.nativeElement.querySelector('time').textContent).toBe('Feb 29, 2024');
    expect(fixture.nativeElement.querySelector('time').getAttribute('datetime')).toBe('2024-02-29');
    expect(facade.detail).toHaveBeenCalledWith(exampleTask.id);
    fixture.componentInstance.retry();
    expect(facade.detail).toHaveBeenCalledTimes(2);
    spyOn(fixture.componentInstance.editRequested, 'emit');
    spyOn(fixture.componentInstance.canceled, 'emit');
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'));
    buttons.find((button) => button.textContent?.trim() === 'Edit task')?.click();
    buttons.find((button) => button.textContent?.trim() === 'Close')?.click();
    expect(fixture.componentInstance.editRequested.emit).toHaveBeenCalledWith(exampleTask);
    expect(fixture.componentInstance.canceled.emit).toHaveBeenCalled();
  });
});
