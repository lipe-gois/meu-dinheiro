import type { ComponentProps } from 'react';

export function CalendarInput(props: ComponentProps<'input'> & { type: 'date' | 'month' }) {
  return <span className="calendar-control"><input {...props} /></span>;
}
