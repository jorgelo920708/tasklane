import { Pipe, PipeTransform } from '@angular/core';

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
/** Format the calendar string directly, without creating a timezone-dependent Date. */
@Pipe({ name: 'calendarDate', standalone: true, pure: true })
export class CalendarDatePipe implements PipeTransform {
  transform(value: string): string {
    const [year, month, day] = value.split('-');
    const monthName = monthNames[Number(month) - 1];
    return year && monthName && day ? `${monthName} ${Number(day)}, ${year}` : value;
  }
}
