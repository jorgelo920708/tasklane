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
import { CalendarDatePipe } from '../../../shared/pipes/calendar-date.pipe';
import { dependencyNames } from '../../../core/di/dependency-names';
import { TasksFacade } from '../tasks.facade';
import { TaskItem, taskStatusKeys } from '../tasks.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-detail',
  imports: [AsyncPipe, CalendarDatePipe, TranslatePipe],
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent implements OnChanges {
  @Input({ required: true }) taskId = '';
  @Output() readonly editRequested = new EventEmitter<TaskItem>();
  @Output() readonly canceled = new EventEmitter<void>();
  readonly tasksViewModel$ = this.tasksFacade.tasksViewModel$;
  readonly taskStatusKeys = taskStatusKeys;
  constructor(@Inject(dependencyNames.tasksFacade) private readonly tasksFacade: TasksFacade) {}
  ngOnChanges() {
    this.tasksFacade.detail(this.taskId);
  }
  retry() {
    this.tasksFacade.detail(this.taskId);
  }
}
