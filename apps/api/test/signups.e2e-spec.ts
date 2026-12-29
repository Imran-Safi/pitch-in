import type { INestApplication } from '@nestjs/common';
import type { Event, Shift } from '@pitch-in/shared';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { at, createTestApp, signedInAs, type TestAgent } from './test-app.js';

let app: INestApplication;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

/** Posts an event with one slot of this capacity and returns the slot's id. */
async function slotWithCapacity(capacity: number): Promise<string> {
  return (await eventWithOneSlot(capacity)).slots[0].id;
}

async function eventWithOneSlot(
  capacity: number,
  organizer?: TestAgent,
): Promise<Event> {
  organizer ??= await signedInAs(app, 'organizer');
  const created = await organizer
    .post('/api/events')
    .send({
      title: 'Food drive',
      location: 'Car park',
      startsAt: at(3, 9),
      endsAt: at(3, 12),
      slots: [
        { title: 'Sorting', startsAt: at(3, 9), endsAt: at(3, 12), capacity },
      ],
    })
    .expect(201);
  return created.body as Event;
}

/** Posts an event four days from now with these slots, each given as [start hour, end hour] UTC. */
async function eventWithSlots(...hours: [number, number][]): Promise<Event> {
  const organizer = await signedInAs(app, 'organizer');
  const created = await organizer
    .post('/api/events')
    .send({
      title: 'Fun run',
      location: 'Park',
      startsAt: at(4, 6),
      endsAt: at(4, 20),
      slots: hours.map(([start, end], index) => ({
        title: `Slot ${index + 1}`,
        startsAt: at(4, start),
        endsAt: at(4, end),
        capacity: 5,
      })),
    })
    .expect(201);
  return created.body as Event;
}

function slotId(event: Event, title: string): string {
  const slot = event.slots.find((candidate) => candidate.title === title);
  if (!slot) {
    throw new Error(`No slot called ${title}`);
  }
  return slot.id;
}

async function spotsLeft(slotId: string): Promise<number> {
  const [row] = (await app.get(DataSource).query(
    `SELECT s.capacity - count(su.id)::int AS spots_left
       FROM slots s LEFT JOIN signups su ON su.slot_id = s.id
      WHERE s.id = $1 GROUP BY s.id`,
    [slotId],
  )) as { spots_left: number }[];
  return row.spots_left;
}

describe('signing up for slots', () => {
  it('takes a spot, lists it under my shifts, and gives it back on cancel', async () => {
    const event = await eventWithOneSlot(2);
    const slotId = event.slots[0].id;
    const volunteer = await signedInAs(app, 'volunteer');

    await volunteer.post(`/api/slots/${slotId}/signup`).expect(204);

    const updated = (await volunteer.get(`/api/events/${event.id}`).expect(200))
      .body as Event;
    expect(updated.spotsLeft).toBe(1);
    expect(updated.slots[0].spotsLeft).toBe(1);
    const shifts = (await volunteer.get('/api/me/shifts').expect(200))
      .body as Shift[];
    expect(shifts).toEqual([
      expect.objectContaining({
        slotId,
        title: 'Sorting',
        event: expect.objectContaining({ title: 'Food drive' }),
      }),
    ]);

    await volunteer.delete(`/api/slots/${slotId}/signup`).expect(204);
    expect(await spotsLeft(slotId)).toBe(2);
    await volunteer.get('/api/me/shifts').expect(200, []);
  });

  it('never overbooks a slot, even when everyone asks at the same moment', async () => {
    const slotId = await slotWithCapacity(3);
    const volunteers = await Promise.all(
      Array.from({ length: 10 }, () => signedInAs(app, 'volunteer')),
    );

    const responses = await Promise.all(
      volunteers.map((volunteer) =>
        volunteer.post(`/api/slots/${slotId}/signup`),
      ),
    );

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);
    expect(statuses).toEqual([
      204, 204, 204, 409, 409, 409, 409, 409, 409, 409,
    ]);
    expect(await spotsLeft(slotId)).toBe(0);
  });

  it('refuses a second sign-up for the same slot', async () => {
    const slotId = await slotWithCapacity(5);
    const volunteer = await signedInAs(app, 'volunteer');

    await volunteer.post(`/api/slots/${slotId}/signup`).expect(204);
    const second = await volunteer
      .post(`/api/slots/${slotId}/signup`)
      .expect(409);

    expect(second.body).toMatchObject({
      message: 'You are already signed up for this slot',
    });
  });

  it('refuses slots that have already started', async () => {
    const slotId = await slotWithCapacity(5);
    await app
      .get(DataSource)
      .query(
        `UPDATE slots SET starts_at = now() - interval '1 hour' WHERE id = $1`,
        [slotId],
      );
    const volunteer = await signedInAs(app, 'volunteer');

    const response = await volunteer
      .post(`/api/slots/${slotId}/signup`)
      .expect(409);

    expect(response.body).toMatchObject({
      message: 'This slot has already started',
    });
  });

  it('is only for volunteer accounts', async () => {
    const slotId = await slotWithCapacity(5);
    const organizer = await signedInAs(app, 'organizer');

    await organizer.post(`/api/slots/${slotId}/signup`).expect(403);
    await request(app.getHttpServer())
      .post(`/api/slots/${slotId}/signup`)
      .expect(401);
  });

  it('shows an organizer who signed up for their event, and nobody else', async () => {
    const organizer = await signedInAs(app, 'organizer');
    const event = await eventWithOneSlot(5, organizer);
    const slotId = event.slots[0].id;
    const first = await signedInAs(app, 'volunteer', 'Ada');
    const second = await signedInAs(app, 'volunteer', 'Grace');
    await first.post(`/api/slots/${slotId}/signup`).expect(204);
    await second.post(`/api/slots/${slotId}/signup`).expect(204);

    const roster = await organizer
      .get(`/api/events/${event.id}/signups`)
      .expect(200);

    expect(roster.body).toEqual([
      {
        slotId,
        volunteers: [
          { name: 'Ada', email: expect.stringMatching(/@example\.com$/) },
          { name: 'Grace', email: expect.stringMatching(/@example\.com$/) },
        ],
      },
    ]);
    const otherOrganizer = await signedInAs(app, 'organizer');
    await otherOrganizer.get(`/api/events/${event.id}/signups`).expect(404);
    await first.get(`/api/events/${event.id}/signups`).expect(403);
  });

  it('refuses a shift that overlaps one you already have, but allows back-to-back', async () => {
    const event = await eventWithSlots([9, 11], [10, 12], [11, 13]);
    const otherEvent = await eventWithSlots([10, 11]);
    const volunteer = await signedInAs(app, 'volunteer');

    await volunteer
      .post(`/api/slots/${slotId(event, 'Slot 1')}/signup`)
      .expect(204);

    const overlapping = await volunteer
      .post(`/api/slots/${slotId(event, 'Slot 2')}/signup`)
      .expect(409);
    expect(overlapping.body).toMatchObject({
      message: 'You already have a shift at that time: Slot 1 at Fun run',
    });
    await volunteer
      .post(`/api/slots/${slotId(otherEvent, 'Slot 1')}/signup`)
      .expect(409);
    await volunteer
      .post(`/api/slots/${slotId(event, 'Slot 3')}/signup`)
      .expect(204);
  });

  it('lets only one of two overlapping sign-ups through when both are sent at once', async () => {
    // Repeated because a race only sometimes lines up; without the volunteer lock this fails within a few rounds.
    for (let round = 0; round < 5; round++) {
      const event = await eventWithSlots([9, 11], [10, 12]);
      const volunteer = await signedInAs(app, 'volunteer');

      const responses = await Promise.all([
        volunteer.post(`/api/slots/${slotId(event, 'Slot 1')}/signup`),
        volunteer.post(`/api/slots/${slotId(event, 'Slot 2')}/signup`),
      ]);

      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);
      expect(statuses).toEqual([204, 409]);
    }
  });
});
