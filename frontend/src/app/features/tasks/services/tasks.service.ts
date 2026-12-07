import { Inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs';
import { TaskContract, TaskFilters, TaskInput, TaskItem } from '../models/tasks.models';
export function mapTask(task: TaskContract): TaskItem {
  const { due_date: dueDate, ...properties } = task;
  return { ...properties, dueDate };
}
@Injectable()
export class TasksService {
  constructor(@Inject(HttpClient) private readonly httpClient: HttpClient) {}
  list(filters: TaskFilters) {
    let parameters = new HttpParams();
    if (filters.search) parameters = parameters.set('search', filters.search);
    if (filters.status) parameters = parameters.set('status', filters.status);
    return this.httpClient
      .get<TaskContract[]>('/api/tasks', { params: parameters })
      .pipe(map((tasks) => tasks.map(mapTask)));
  }
  get(id: string) {
    return this.httpClient.get<TaskContract>(`/api/tasks/${id}`).pipe(map(mapTask));
  }
  save(input: TaskInput, id?: string) {
    const { dueDate, ...properties } = input;
    const body = { ...properties, due_date: dueDate };
    return (
      id
        ? this.httpClient.put<TaskContract>(`/api/tasks/${id}`, body)
        : this.httpClient.post<TaskContract>('/api/tasks', body)
    ).pipe(map(mapTask));
  }
  delete(id: string) {
    return this.httpClient.delete<void>(`/api/tasks/${id}`);
  }
}
