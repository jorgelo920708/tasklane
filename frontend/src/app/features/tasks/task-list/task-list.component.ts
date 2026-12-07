import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  Inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { distinctUntilChanged, filter, map } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { DialogComponent } from '../../../shared/dialog/dialog.component';
import { TaskListFacade } from './task-list.facade';
import { TaskFormComponent } from '../task-form/task-form.component';
import { TaskDetailComponent } from '../task-detail/task-detail.component';
import { TaskItem } from '../models/tasks.models';
import { TaskTableComponent } from '../task-table/task-table.component';

type TaskDialogMode = 'create' | 'edit' | 'detail' | 'delete';
@Component({
  selector: 'app-task-list',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    DialogComponent,
    TaskFormComponent,
    TaskDetailComponent,
    TaskTableComponent,
  ],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskListComponent implements OnInit {
  readonly taskListViewModel$ = this.taskListFacade.taskListViewModel$;
  @ViewChild(TaskTableComponent) private taskTable?: TaskTableComponent;
  readonly modalTitles: Record<TaskDialogMode, string> = {
    create: 'Create task',
    edit: 'Edit task',
    detail: 'Task details',
    delete: 'Delete task?',
  };
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });
  modalMode: TaskDialogMode | null = null;
  modalTask: TaskItem | null = null;

  constructor(
    @Inject(dependencyNames.taskListFacade) private readonly taskListFacade: TaskListFacade,
    @Inject(DestroyRef) private readonly destroyRef: DestroyRef,
    @Inject(ChangeDetectorRef) private readonly changeDetectorRef: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.taskListFacade.load();
    this.taskListViewModel$
      .pipe(
        map((state) => state.success),
        distinctUntilChanged(),
        filter((success) => success !== null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.closeModal();
        this.changeDetectorRef.markForCheck();
      });
  }

  clearFilters() {
    this.filters.reset({ search: '', status: '' });
    this.search();
  }

  search() {
    this.taskListFacade.load(this.filters.getRawValue());
  }

  openModal(mode: TaskDialogMode, task: TaskItem | null = null) {
    this.taskTable?.closeActionMenus(true);
    this.taskListFacade.clearFeedback();
    this.modalTask = task;
    this.modalMode = mode;
  }

  closeModal() {
    this.modalMode = null;
    this.modalTask = null;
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
    if (this.modalTask) this.taskListFacade.delete(this.modalTask.id);
  }
}
