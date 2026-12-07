import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Inject,
  Input,
  OnChanges,
  OnInit,
  Output,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { dependencyNames } from '../../../core/di/dependency-names';
import { TasksFacade } from '../tasks.facade';
import { TaskItem, TaskStatus } from '../tasks.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-form',
  imports: [AsyncPipe, ReactiveFormsModule, TranslatePipe],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskFormComponent implements OnInit, OnChanges {
  @Input() task: TaskItem | null = null;
  @Output() readonly canceled = new EventEmitter<void>();
  readonly tasksViewModel$ = this.tasksFacade.tasksViewModel$;
  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(2000)],
    }),
    dueDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{4}-\d{2}-\d{2}$/)],
    }),
    status: new FormControl<TaskStatus>('pending', { nonNullable: true }),
  });
  constructor(@Inject(dependencyNames.tasksFacade) private readonly tasksFacade: TasksFacade) {}
  ngOnInit() {
    this.tasksFacade.clearFeedback();
  }
  ngOnChanges() {
    this.form.reset(
      this.task
        ? {
            title: this.task.title,
            description: this.task.description ?? '',
            dueDate: this.task.dueDate,
            status: this.task.status,
          }
        : { title: '', description: '', dueDate: '', status: 'pending' },
    );
  }
  submit() {
    this.form.markAllAsTouched();
    if (this.form.valid) this.tasksFacade.save(this.form.getRawValue(), this.task?.id);
  }
}
