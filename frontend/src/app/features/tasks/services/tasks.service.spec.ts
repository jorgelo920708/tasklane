import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TasksService } from './tasks.service';
import { exampleTask, exampleInput } from '../tasks-fixtures.spec';
const contract = { ...exampleTask, due_date: exampleTask.dueDate };
describe('TasksService', () => {
  let service: TasksService;
  let requests: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TasksService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TasksService);
    requests = TestBed.inject(HttpTestingController);
  });
  afterEach(() => requests.verify());
  it('maps calendar dates and filters', () => {
    service.list({ search: 'a & b', status: 'pending' }).subscribe((tasks) => {
      expect(tasks[0]?.dueDate).toBe('2024-02-29');
      expect('due_date' in (tasks[0] ?? {})).toBeFalse();
    });
    const request = requests.expectOne((request) => request.url === '/api/tasks');
    expect(request.request.params.get('search')).toBe('a & b');
    expect(request.request.params.get('status')).toBe('pending');
    request.flush([contract]);
  });
  it('omits empty filters', () => {
    service.list({ search: '', status: '' }).subscribe();
    const request = requests.expectOne('/api/tasks');
    expect(request.request.params.keys()).toEqual([]);
    request.flush([]);
  });
  it('gets details', () => {
    service.get('task-1').subscribe((task) => expect(task.dueDate).toBe(exampleTask.dueDate));
    requests.expectOne('/api/tasks/task-1').flush(contract);
  });
  it('creates and updates with due_date', () => {
    service.save(exampleInput).subscribe();
    let request = requests.expectOne('/api/tasks');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.due_date).toBe('2024-02-29');
    expect(request.request.body.dueDate).toBeUndefined();
    request.flush(contract);
    service.save(exampleInput, 'task-1').subscribe();
    request = requests.expectOne('/api/tasks/task-1');
    expect(request.request.method).toBe('PUT');
    request.flush(contract);
  });
  it('deletes a task', () => {
    service.delete('task-1').subscribe();
    const request = requests.expectOne('/api/tasks/task-1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
