import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Inject,
  Input,
  OnChanges,
  Output,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { dependencyNames } from '../../../core/di/dependency-names';
import { TaskDetailFacade } from './task-detail.facade';
import { TaskItem, taskStatusLabels } from '../models/tasks.models';
@Component({
  selector: 'app-task-detail',
  imports: [AsyncPipe],
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent implements OnChanges {
  @Input({ required: true }) taskId = '';
  @Output() readonly editRequested = new EventEmitter<TaskItem>();
  @Output() readonly canceled = new EventEmitter<void>();
  readonly taskListViewModel$ = this.taskDetailFacade.taskListViewModel$;
  readonly taskStatusLabels = taskStatusLabels;
  constructor(
    @Inject(dependencyNames.taskDetailFacade) private readonly taskDetailFacade: TaskDetailFacade,
  ) {}
  ngOnChanges() {
    this.taskDetailFacade.detail(this.taskId);
  }
  retry() {
    this.taskDetailFacade.detail(this.taskId);
  }
}
