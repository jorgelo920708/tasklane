import { CalendarDatePipe } from './calendar-date.pipe';

describe('CalendarDatePipe', () => {
  const pipe = new CalendarDatePipe();

  it('shows a readable calendar date without a timezone conversion', () => {
    expect(pipe.transform('2024-02-29')).toBe('Feb 29, 2024');
    expect(pipe.transform('2026-12-06')).toBe('Dec 6, 2026');
    expect(pipe.transform('2027-01-01')).toBe('Jan 1, 2027');
  });
  it('preserves unexpected input instead of inventing another date', () => {
    expect(pipe.transform('invalid')).toBe('invalid');
    expect(pipe.transform('2026-13-01')).toBe('2026-13-01');
    expect(pipe.transform('2026-01')).toBe('2026-01');
  });
});
