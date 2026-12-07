import { ChangeDetectionStrategy, Component, DestroyRef, Inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { filter, take } from 'rxjs';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskFormFacade } from './task-form.facade';
import { TaskStatus } from '../tasks.models';
@Component({
  selector: 'app-task-form',
  imports: [AsyncPipe, RouterLink, ReactiveFormsModule],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskFormComponent implements OnInit {
  readonly taskListViewModel$ = this.taskFormFacade.taskListViewModel$;
  readonly taskId = this.route.snapshot.paramMap.get('id') ?? undefined;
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
  constructor(
    @Inject(dependencyNames.taskFormFacade) private readonly taskFormFacade: TaskFormFacade,
    @Inject(ActivatedRoute) private readonly route: ActivatedRoute,
    @Inject(DestroyRef) private readonly destroyRef: DestroyRef,
  ) {}
  ngOnInit() {
    this.taskFormFacade.clearFeedback();
    if (this.taskId) {
      this.taskFormFacade.detail(this.taskId);
      this.taskListViewModel$
        .pipe(
          filter((state) => state.selected?.id === this.taskId),
          take(1),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((state) => {
          const task = state.selected;
          if (task) this.form.patchValue({ ...task, description: task.description ?? '' });
        });
    }
  }
  submit() {
    this.form.markAllAsTouched();
    if (this.form.valid) this.taskFormFacade.save(this.form.getRawValue(), this.taskId);
  }
  retry() {
    if (this.taskId) this.taskFormFacade.detail(this.taskId);
  }
}
