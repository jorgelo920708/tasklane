export type TaskStatus = 'pending' | 'inProgress' | 'completed';
export interface TaskItem {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string;
  isOverdue: boolean;
}
export interface TaskContract extends Omit<TaskItem, 'dueDate'> {
  due_date: string;
}
export interface TaskInput {
  title: string;
  description: string;
  dueDate: string;
  status: TaskStatus;
}
export interface TaskFilters {
  search: string;
  status: string;
}
export const taskStatusKeys: Record<TaskStatus, string> = {
  pending: 'tasks.status.pending',
  inProgress: 'tasks.status.inProgress',
  completed: 'tasks.status.completed',
};
