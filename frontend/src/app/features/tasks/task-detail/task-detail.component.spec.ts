import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskDetailComponent } from './task-detail.component';
import { tasksInitialState } from '../store/tasks.state';
import { exampleTask } from '../tasks-fixtures.spec';
describe('TaskDetailComponent', () => {
  it('loads and displays a task and retries', () => {
    const facade = {
      taskListViewModel$: of({ ...tasksInitialState, selected: exampleTask }),
      detail: jasmine.createSpy('detail'),
    };
    TestBed.configureTestingModule({
      imports: [TaskDetailComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: exampleTask.id }) } },
        },
        { provide: dependencyNames.taskDetailFacade, useValue: facade },
      ],
    });
    const fixture = TestBed.createComponent(TaskDetailComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Notes');
    expect(facade.detail).toHaveBeenCalledWith(exampleTask.id);
    fixture.componentInstance.retry();
    expect(facade.detail).toHaveBeenCalledTimes(2);
  });
});
