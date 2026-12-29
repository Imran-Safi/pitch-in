import {
  createEventSchema,
  slotInputSchema,
  type CreateEventInput,
} from '@pitch-in/shared';
import { z } from 'zod';

const timeField = z.string().regex(/^\d{2}:\d{2}$/, 'Enter a time');

/**
 * What the form edits: one date plus times, since events happen on a single day. Field rules are taken
 * from the shared schema so the messages match the API's.
 */
export const eventFormSchema = z.object({
  title: createEventSchema.shape.title,
  location: createEventSchema.shape.location,
  description: createEventSchema.shape.description,
  date: z.iso.date('Pick a date'),
  startTime: timeField,
  endTime: timeField,
  slots: z
    .array(
      z.object({
        title: slotInputSchema.shape.title,
        startTime: timeField,
        endTime: timeField,
        capacity: slotInputSchema.shape.capacity,
      }),
    )
    .min(1, 'Add at least one slot'),
});
export type EventFormValues = z.input<typeof eventFormSchema>;

export const emptySlot: EventFormValues['slots'][number] = {
  title: '',
  startTime: '',
  endTime: '',
  capacity: 1,
};

/** Combines the date with each time in the browser's time zone and sends it as UTC. */
function toIso(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString();
}

export function toCreateEventInput(
  values: z.output<typeof eventFormSchema>,
): CreateEventInput {
  return {
    title: values.title,
    location: values.location,
    description: values.description,
    startsAt: toIso(values.date, values.startTime),
    endsAt: toIso(values.date, values.endTime),
    slots: values.slots.map((slot) => ({
      title: slot.title,
      startsAt: toIso(values.date, slot.startTime),
      endsAt: toIso(values.date, slot.endTime),
      capacity: slot.capacity,
    })),
  };
}

/**
 * Maps a path from the shared schema (which uses startsAt/endsAt) to the form field that holds it,
 * e.g. ['slots', 0, 'endsAt'] -> 'slots.0.endTime'.
 */
export function formFieldFor(path: PropertyKey[]): string {
  return path
    .map((segment) =>
      segment === 'startsAt'
        ? 'startTime'
        : segment === 'endsAt'
          ? 'endTime'
          : String(segment),
    )
    .join('.');
}
