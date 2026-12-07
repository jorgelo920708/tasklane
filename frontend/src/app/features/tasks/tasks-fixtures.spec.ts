import { TaskItem } from './models/tasks.models';
export const exampleTask: TaskItem = {
  id: 'task-1',
  userId: 'owner-1',
  title: 'Read a chapter',
  description: 'Notes',
  status: 'pending',
  dueDate: '2024-02-29',
  isOverdue: true,
};
export const exampleInput = {
  title: 'Read a chapter',
  description: 'Notes',
  status: 'pending' as const,
  dueDate: '2024-02-29',
};
