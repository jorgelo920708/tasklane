import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskListFacade } from './task-list.facade';
import { TaskItem, taskStatusLabels } from '../tasks.models';
@Component({
  selector: 'app-task-list',
  imports: [AsyncPipe, RouterLink, ReactiveFormsModule],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskListComponent implements OnInit {
  readonly taskListViewModel$ = this.taskListFacade.taskListViewModel$;
  readonly taskStatusLabels = taskStatusLabels;
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });
  pendingDeletion: TaskItem | null = null;
  constructor(
    @Inject(dependencyNames.taskListFacade) private readonly taskListFacade: TaskListFacade,
  ) {}
  ngOnInit() {
    this.taskListFacade.load();
  }
  search() {
    this.taskListFacade.load(this.filters.getRawValue());
  }
  changeStatus(task: TaskItem) {
    this.taskListFacade.save(
      {
        title: task.title,
        description: task.description ?? '',
        dueDate: task.dueDate,
        status: task.status === 'completed' ? 'pending' : 'completed',
      },
      task.id,
    );
  }
  confirmDelete() {
    if (this.pendingDeletion) {
      this.taskListFacade.delete(this.pendingDeletion.id);
      this.pendingDeletion = null;
    }
  }
}
