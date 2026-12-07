const taskMonthNames = [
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
export function formatTaskDueDate(dueDate: string): string {
  const [year, month, day] = dueDate.split('-');
  const monthName = taskMonthNames[Number(month) - 1];
  return year && monthName && day ? `${monthName} ${Number(day)}, ${year}` : dueDate;
}
