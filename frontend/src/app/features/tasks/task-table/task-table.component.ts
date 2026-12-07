import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Inject,
  Input,
  Output,
} from '@angular/core';
import { formatTaskDueDate } from '../utils/task-dates';
import { TaskItem, taskStatusLabels } from '../models/tasks.models';

@Component({
  selector: 'app-task-table',
  templateUrl: './task-table.component.html',
  styleUrl: './task-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'dismissOtherActionMenus($event)',
    '(document:keydown.escape)': 'closeActionMenus(true)',
  },
})
export class TaskTableComponent {
  @Input({ required: true }) items: TaskItem[] = [];
  @Input() loading = false;
  @Input() saving = false;

  @Output() readonly taskSelected = new EventEmitter<TaskItem>();
  @Output() readonly editRequested = new EventEmitter<TaskItem>();
  @Output() readonly deleteRequested = new EventEmitter<TaskItem>();
  @Output() readonly completionToggled = new EventEmitter<TaskItem>();

  readonly taskStatusLabels = taskStatusLabels;
  readonly formatTaskDueDate = formatTaskDueDate;

  constructor(@Inject(ElementRef) private readonly elementRef: ElementRef<HTMLElement>) {}

  toggleCompletion(task: TaskItem, event: Event) {
    if (event.target instanceof HTMLInputElement)
      event.target.checked = task.status === 'completed';
    this.completionToggled.emit(task);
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
}
