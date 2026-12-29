import { z } from 'zod';

const dateTime = z.iso.datetime({
  offset: true,
  error: 'Enter a date and time',
});

const isAfter = (end: string, start: string) => new Date(end) > new Date(start);

export const slotInputSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter what this slot is for').max(100),
    startsAt: dateTime,
    endsAt: dateTime,
    capacity: z
      .int('Enter a whole number')
      .min(1, 'At least 1 person')
      .max(500, 'At most 500 people'),
  })
  .refine((slot) => isAfter(slot.endsAt, slot.startsAt), {
    message: 'End time must be after the start time',
    path: ['endsAt'],
  });
export type SlotInput = z.input<typeof slotInputSchema>;

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title').max(120),
    description: z.string().trim().max(2000).default(''),
    location: z.string().trim().min(1, 'Enter a location').max(200),
    startsAt: dateTime,
    endsAt: dateTime,
    slots: z.array(slotInputSchema).min(1, 'Add at least one slot').max(50),
  })
  .superRefine((event, ctx) => {
    if (!isAfter(event.startsAt, new Date().toISOString())) {
      ctx.addIssue({
        code: 'custom',
        message: 'The event must start in the future',
        path: ['startsAt'],
      });
    }
    if (!isAfter(event.endsAt, event.startsAt)) {
      ctx.addIssue({
        code: 'custom',
        message: 'End time must be after the start time',
        path: ['endsAt'],
      });
    }
    event.slots.forEach((slot, index) => {
      const startsEarly = new Date(slot.startsAt) < new Date(event.startsAt);
      const endsLate = new Date(slot.endsAt) > new Date(event.endsAt);
      if (startsEarly || endsLate) {
        ctx.addIssue({
          code: 'custom',
          message: 'Slot must fit within the event times',
          path: ['slots', index, startsEarly ? 'startsAt' : 'endsAt'],
        });
      }
    });
  });
export type CreateEventInput = z.input<typeof createEventSchema>;

export const slotSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.number(),
  spotsLeft: z.number(),
});
export type Slot = z.infer<typeof slotSchema>;

export const eventSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  location: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  organizerName: z.string(),
  slotCount: z.number(),
  volunteersNeeded: z.number(),
  spotsLeft: z.number(),
});
export type EventSummary = z.infer<typeof eventSummarySchema>;

export const eventSchema = eventSummarySchema.extend({
  description: z.string(),
  organizerId: z.uuid(),
  slots: z.array(slotSchema),
});
export type Event = z.infer<typeof eventSchema>;

/** A slot the signed-in volunteer has signed up for. */
export const shiftSchema = z.object({
  slotId: z.uuid(),
  title: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  event: z.object({
    id: z.uuid(),
    title: z.string(),
    location: z.string(),
  }),
});
export type Shift = z.infer<typeof shiftSchema>;

/** Who has signed up for each slot of an event. Only shown to the event's organizer. */
export const eventSignupsSchema = z.array(
  z.object({
    slotId: z.uuid(),
    volunteers: z.array(z.object({ name: z.string(), email: z.string() })),
  }),
);
export type EventSignups = z.infer<typeof eventSignupsSchema>;
