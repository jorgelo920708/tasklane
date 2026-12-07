import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { TaskFormComponent } from './task-form.component';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('TaskFormComponent', () => {
  function setup(edit = false) {
    const facade = {
      taskListViewModel$: of(tasksInitialState),
      save: jasmine.createSpy('save'),
      clearFeedback: jasmine.createSpy('clearFeedback'),
    };
    TestBed.configureTestingModule({
      imports: [TaskFormComponent],
      providers: [{ provide: dependencyNames.taskFormFacade, useValue: facade }],
    });
    const fixture = TestBed.createComponent(TaskFormComponent);
    fixture.componentRef.setInput('task', edit ? { ...exampleTask, description: null } : null);
    fixture.detectChanges();
    return { fixture, facade };
  }
  it('rejects blank titles and requires a date', () => {
    const { fixture, facade } = setup();
    const component = fixture.componentInstance;
    component.submit();
    expect(facade.save).not.toHaveBeenCalled();
    component.form.patchValue({ title: '   ', dueDate: '2026-03-08' });
    expect(component.form.invalid).toBeTrue();
    component.form.setValue(exampleInput);
    component.submit();
    expect(facade.save).toHaveBeenCalledWith(exampleInput, undefined);
  });
  it('prefills an edit without changing the calendar date and can cancel', () => {
    const { fixture, facade } = setup(true);
    expect(fixture.componentInstance.form.controls.dueDate.value).toBe('2024-02-29');
    expect(fixture.componentInstance.form.controls.description.value).toBe('');
    fixture.componentInstance.submit();
    expect(facade.save).toHaveBeenCalledWith({ ...exampleInput, description: '' }, exampleTask.id);
    spyOn(fixture.componentInstance.canceled, 'emit');
    fixture.nativeElement.querySelector('button[type=button]').click();
    expect(fixture.componentInstance.canceled.emit).toHaveBeenCalled();
  });
  it('resets an existing task when switching to creation', () => {
    const { fixture } = setup(true);
    fixture.componentRef.setInput('task', null);
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.title.value).toBe('');
    expect(fixture.componentInstance.form.controls.status.value).toBe('pending');
  });
});
