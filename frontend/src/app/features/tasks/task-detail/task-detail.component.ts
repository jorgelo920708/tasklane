import { ChangeDetectionStrategy, Component, Inject, OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { dependencyNames } from '../../../core/dependency-names';
import { TaskDetailFacade } from './task-detail.facade';
import { taskStatusLabels } from '../tasks.models';
@Component({
  selector: 'app-task-detail',
  imports: [AsyncPipe, RouterLink],
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent implements OnInit {
  readonly taskListViewModel$ = this.taskDetailFacade.taskListViewModel$;
  readonly taskStatusLabels = taskStatusLabels;
  constructor(
    @Inject(dependencyNames.taskDetailFacade) private readonly taskDetailFacade: TaskDetailFacade,
    @Inject(ActivatedRoute) private readonly route: ActivatedRoute,
  ) {}
  ngOnInit() {
    this.taskDetailFacade.detail(this.route.snapshot.paramMap.get('id') ?? '');
  }
  retry() {
    this.ngOnInit();
  }
}
