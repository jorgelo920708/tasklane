import { TestBed } from '@angular/core/testing';
import { TaskTableComponent } from './task-table.component';
import { exampleTask } from '../tasks-fixtures.spec';

describe('TaskTableComponent', () => {
  it('renders rows and emits selection and completion without changing server state', () => {
    TestBed.configureTestingModule({ imports: [TaskTableComponent] });
    const fixture = TestBed.createComponent(TaskTableComponent);
    fixture.componentRef.setInput('items', [exampleTask]);
    const selected = jasmine.createSpy('selected');
    const toggled = jasmine.createSpy('toggled');
    const selection = fixture.componentInstance.taskSelected.subscribe(selected);
    const completion = fixture.componentInstance.completionToggled.subscribe(toggled);
    fixture.detectChanges();

    const row = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    expect(row.getAttribute('data-task-id')).toBe(exampleTask.id);
    row.querySelector<HTMLButtonElement>('.task-list__title')!.click();
    expect(selected).toHaveBeenCalledWith(exampleTask);

    const checkbox = row.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    checkbox.click();
    expect(toggled).toHaveBeenCalledWith(exampleTask);
    expect(checkbox.checked).toBeFalse();

    fixture.componentInstance.onActionsToggle(new Event('toggle'));
    selection.unsubscribe();
    completion.unsubscribe();
  });
});
