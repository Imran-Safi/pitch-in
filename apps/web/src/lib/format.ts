// Times are stored in UTC and shown in the viewer's own time zone and locale.
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

/** e.g. "Sun, Jan 10, 3:00 – 10:00 PM" */
export function formatDateTimeRange(start: string, end: string): string {
  return dateTimeFormat.formatRange(new Date(start), new Date(end));
}

/** e.g. "3:00 – 5:00 PM" */
export function formatTimeRange(start: string, end: string): string {
  return timeFormat.formatRange(new Date(start), new Date(end));
}
