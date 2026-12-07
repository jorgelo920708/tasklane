import { formatTaskDueDate } from './task-dates';
describe('formatTaskDueDate', () => {
  it('shows a readable calendar date without a timezone conversion', () => {
    expect(formatTaskDueDate('2024-02-29')).toBe('Feb 29, 2024');
    expect(formatTaskDueDate('2026-12-06')).toBe('Dec 6, 2026');
    expect(formatTaskDueDate('2027-01-01')).toBe('Jan 1, 2027');
  });
  it('preserves unexpected input instead of inventing another date', () => {
    expect(formatTaskDueDate('invalid')).toBe('invalid');
    expect(formatTaskDueDate('2026-13-01')).toBe('2026-13-01');
    expect(formatTaskDueDate('2026-01')).toBe('2026-01');
  });
});
