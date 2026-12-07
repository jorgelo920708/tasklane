import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { distinctUntilChanged, filter, map } from 'rxjs';
import { dependencyNames } from '../../../core/di/dependency-names';
import { DialogComponent } from '../../../shared/dialog/dialog.component';
import { TasksFacade } from '../tasks.facade';
import { TaskFormComponent } from '../task-form/task-form.component';
import { TaskDetailComponent } from '../task-detail/task-detail.component';
import { CalendarDatePipe } from '../../../shared/pipes/calendar-date.pipe';
import { TaskItem, taskStatusKeys } from '../tasks.models';
type TaskDialogMode = 'create' | 'edit' | 'detail' | 'delete';

import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-list',
  imports: [
    AsyncPipe,
    CalendarDatePipe,
    TranslatePipe,
    ReactiveFormsModule,
    DialogComponent,
    TaskFormComponent,
    TaskDetailComponent,
  ],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'dismissOtherActionMenus($event)',
    '(document:keydown.escape)': 'closeActionMenus(true)',
  },
})
export class TaskListComponent implements OnInit {
  readonly tasksViewModel$ = this.tasksFacade.tasksViewModel$;
  readonly taskStatusKeys = taskStatusKeys;
  readonly modalTitleKeys: Record<TaskDialogMode, string> = {
    create: 'tasks.createTask',
    edit: 'tasks.editTask',
    detail: 'tasks.detailTitle',
    delete: 'tasks.deleteTask',
  };
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });
  modalMode: TaskDialogMode | null = null;
  modalTask: TaskItem | null = null;

  constructor(
    @Inject(dependencyNames.tasksFacade) private readonly tasksFacade: TasksFacade,
    @Inject(ElementRef) private readonly elementRef: ElementRef<HTMLElement>,
    @Inject(DestroyRef) private readonly destroyRef: DestroyRef,
    @Inject(ChangeDetectorRef) private readonly changeDetectorRef: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.tasksFacade.load();
    this.tasksViewModel$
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

  toggleCompletion(task: TaskItem, event: Event) {
    if (event.target instanceof HTMLInputElement)
      event.target.checked = task.status === 'completed';
    this.tasksFacade.toggleCompletion(task);
  }

  dismissOtherActionMenus(event: Event) {
    const target = event.target;
    for (const menu of this.elementRef.nativeElement.querySelectorAll<HTMLDetailsElement>(
      'details[open]',
    )) {
      if (!(target instanceof Node) || !menu.contains(target)) menu.open = false;
    }
  }

  onActionsToggle(event: Event) {
    if (event.target instanceof HTMLDetailsElement && event.target.open)
      this.dismissOtherActionMenus(event);
  }

  closeActionMenus(restoreFocus = false) {
    for (const menu of this.elementRef.nativeElement.querySelectorAll<HTMLDetailsElement>(
      'details[open]',
    )) {
      const restore = restoreFocus && menu.contains(menu.ownerDocument.activeElement);
      menu.open = false;
      if (restore) menu.querySelector<HTMLElement>('summary')?.focus();
    }
  }

  search() {
    this.tasksFacade.load(this.filters.getRawValue());
  }

  openModal(mode: TaskDialogMode, task: TaskItem | null = null) {
    this.closeActionMenus(true);
    this.tasksFacade.clearFeedback();
    this.modalTask = task;
    this.modalMode = mode;
  }

  closeModal() {
    this.modalMode = null;
    this.modalTask = null;
  }

  confirmDelete() {
    if (this.modalTask) this.tasksFacade.delete(this.modalTask.id);
  }
}
