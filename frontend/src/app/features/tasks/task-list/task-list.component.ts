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
import { dependencyNames } from '../../../core/dependency-names';
import { DialogComponent } from '../../../shared/dialog/dialog.component';
import { TaskListFacade } from './task-list.facade';
import { TaskFormComponent } from '../task-form/task-form.component';
import { TaskDetailComponent } from '../task-detail/task-detail.component';
import { formatTaskDueDate } from '../task-dates';
import { TaskItem, taskStatusLabels } from '../tasks.models';
type TaskDialogMode = 'create' | 'edit' | 'detail' | 'delete';
@Component({
  selector: 'app-task-list',
  imports: [
    AsyncPipe,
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
  readonly taskListViewModel$ = this.taskListFacade.taskListViewModel$;
  readonly taskStatusLabels = taskStatusLabels;
  readonly formatTaskDueDate = formatTaskDueDate;
  readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });
  modalMode: TaskDialogMode | null = null;
  modalTask: TaskItem | null = null;
  constructor(
    @Inject(dependencyNames.taskListFacade) private readonly taskListFacade: TaskListFacade,
    @Inject(ElementRef) private readonly elementRef: ElementRef<HTMLElement>,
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
  toggleCompletion(task: TaskItem, event: Event) {
    if (event.target instanceof HTMLInputElement)
      event.target.checked = task.status === 'completed';
    this.changeStatus(task);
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
    this.taskListFacade.load(this.filters.getRawValue());
  }
  openModal(mode: TaskDialogMode, task: TaskItem | null = null) {
    this.closeActionMenus(true);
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
