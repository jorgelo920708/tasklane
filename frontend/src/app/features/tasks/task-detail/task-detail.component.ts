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
import { TasksFacade } from '../tasks.facade';
import { TaskItem, taskStatusLabels } from '../tasks.models';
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
  readonly tasksViewModel$ = this.tasksFacade.tasksViewModel$;
  readonly taskStatusLabels = taskStatusLabels;
  constructor(
    @Inject(dependencyNames.tasksFacade) private readonly tasksFacade: TasksFacade,
  ) {}
  ngOnChanges() {
    this.tasksFacade.detail(this.taskId);
  }
  retry() {
    this.tasksFacade.detail(this.taskId);
  }
}
