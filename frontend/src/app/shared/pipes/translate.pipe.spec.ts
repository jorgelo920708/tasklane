import { TranslatePipe } from './translate.pipe';

describe('TranslatePipe', () => {
  const pipe = new TranslatePipe();

  it('resolves shared and feature-specific keys', () => {
    expect(pipe.transform('common.cancel')).toBe('Cancel');
    expect(pipe.transform('authentication.login.title')).toBe('Welcome back.');
    expect(pipe.transform('tasks.list.emptyTitle')).toBe('No tasks found');
  });

  it('interpolates named parameters, including zero', () => {
    expect(pipe.transform('tasks.list.completeTask', { title: 'Review code' })).toBe(
      'Complete Review code',
    );
    expect(pipe.transform('tasks.list.multipleTaskCount', { count: 0 })).toBe('0 tasks');
    expect(pipe.transform('tasks.list.singleTaskCount', { count: 1 })).toBe('1 task');
  });

  it('returns missing keys and preserves unresolved parameters', () => {
    expect(pipe.transform('missing.key')).toBe('missing.key');
    expect(pipe.transform('tasks.list')).toBe('tasks.list');
    expect(pipe.transform('tasks.list.completeTask')).toBe('Complete {title}');
    expect(pipe.transform('__proto__.toString')).toBe('__proto__.toString');
  });
});
