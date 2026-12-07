import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskFormComponent } from './task-form.component';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
describe('TaskFormComponent', () => {
  function setup(id?: string) {
    const facade = {
      taskListViewModel$: of({
        ...tasksInitialState,
        selected: { ...exampleTask, description: null },
      }),
      detail: jasmine.createSpy('detail'),
      save: jasmine.createSpy('save'),
      clearFeedback: jasmine.createSpy('clearFeedback'),
    };
    TestBed.configureTestingModule({
      imports: [TaskFormComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
        { provide: dependencyNames.taskFormFacade, useValue: facade },
      ],
    });
    const fixture = TestBed.createComponent(TaskFormComponent);
    fixture.detectChanges();
    return { fixture, facade };
  }
  it('rejects blank and whitespace-only titles and requires a date', () => {
    const { fixture, facade } = setup();
    const component = fixture.componentInstance;
    component.submit();
    expect(facade.save).not.toHaveBeenCalled();
    component.form.patchValue({ title: '   ', dueDate: '2026-03-08' });
    expect(component.form.invalid).toBeTrue();
    component.form.setValue(exampleInput);
    component.submit();
    expect(facade.save).toHaveBeenCalledWith(exampleInput, undefined);
    component.retry();
  });
  it('loads an edit form without shifting the date', () => {
    const { fixture, facade } = setup(exampleTask.id);
    expect(fixture.componentInstance.form.controls.dueDate.value).toBe('2024-02-29');
    expect(fixture.componentInstance.form.controls.description.value).toBe('');
    fixture.componentInstance.submit();
    expect(facade.save).toHaveBeenCalled();
    fixture.componentInstance.retry();
    expect(facade.detail).toHaveBeenCalledTimes(2);
  });
});
