import type { INestApplication } from '@nestjs/common';
import type { CreateEventInput, Event } from '@pitch-in/shared';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { at, createTestApp, signedInAs } from './test-app.js';

let app: INestApplication;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

function iftarEvent(
  overrides: Partial<CreateEventInput> = {},
): CreateEventInput {
  return {
    title: 'Community iftar',
    description: 'Dinner for 200 guests.',
    location: 'Main hall',
    startsAt: at(7, 15),
    endsAt: at(7, 22),
    slots: [
      // Listed out of order on purpose: the API returns slots by start time.
      {
        title: 'Clean-up',
        startsAt: at(7, 20),
        endsAt: at(7, 22),
        capacity: 4,
      },
      { title: 'Setup', startsAt: at(7, 15), endsAt: at(7, 17), capacity: 6 },
    ],
    ...overrides,
  };
}

describe('events', () => {
  it('lets an organizer post an event that anyone can then see', async () => {
    const organizer = await signedInAs(app, 'organizer');

    const created = await organizer
      .post('/api/events')
      .send(iftarEvent())
      .expect(201);
    const event = created.body as Event;

    expect(event).toMatchObject({
      title: 'Community iftar',
      organizerName: 'Test organizer',
      slotCount: 2,
      volunteersNeeded: 10,
    });
    expect(event.slots.map((slot) => slot.title)).toEqual([
      'Setup',
      'Clean-up',
    ]);

    const server = app.getHttpServer();
    await request(server).get(`/api/events/${event.id}`).expect(200, event);
    const list = await request(server).get('/api/events').expect(200);
    expect(list.body).toContainEqual(
      expect.objectContaining({ id: event.id, volunteersNeeded: 10 }),
    );
  });

  it('only lets organizers post events', async () => {
    const volunteer = await signedInAs(app, 'volunteer');

    await volunteer.post('/api/events').send(iftarEvent()).expect(403);
    await request(app.getHttpServer())
      .post('/api/events')
      .send(iftarEvent())
      .expect(401);
  });

  it('rejects a slot that falls outside the event times', async () => {
    const organizer = await signedInAs(app, 'organizer');

    const response = await organizer
      .post('/api/events')
      .send(
        iftarEvent({
          slots: [
            {
              title: 'Late',
              startsAt: at(7, 21),
              endsAt: at(7, 23),
              capacity: 2,
            },
          ],
        }),
      )
      .expect(400);

    expect(response.body).toMatchObject({
      message: [
        expect.stringContaining('Slot must fit within the event times'),
      ],
    });
  });

  it('leaves finished events out of the upcoming list', async () => {
    const organizer = await signedInAs(app, 'organizer');
    const created = await organizer
      .post('/api/events')
      .send(iftarEvent({ title: 'Already over' }))
      .expect(201);
    const { id } = created.body as Event;
    // The API won't accept past dates, so move the event into the past directly.
    await app
      .get(DataSource)
      .query(
        `UPDATE events SET starts_at = now() - interval '2 days', ends_at = now() - interval '1 day' WHERE id = $1`,
        [id],
      );

    const list = await request(app.getHttpServer())
      .get('/api/events')
      .expect(200);

    expect(list.body).not.toContainEqual(expect.objectContaining({ id }));
  });

  it('only lets an organizer delete their own events', async () => {
    const owner = await signedInAs(app, 'organizer');
    const otherOrganizer = await signedInAs(app, 'organizer');
    const created = await owner
      .post('/api/events')
      .send(iftarEvent())
      .expect(201);
    const { id } = created.body as Event;

    await otherOrganizer.delete(`/api/events/${id}`).expect(404);
    await request(app.getHttpServer()).get(`/api/events/${id}`).expect(200);

    await owner.delete(`/api/events/${id}`).expect(204);
    await request(app.getHttpServer()).get(`/api/events/${id}`).expect(404);
    await request(app.getHttpServer()).get('/api/events/not-an-id').expect(404);
  });

  it('offers each slot as a calendar file anyone can download', async () => {
    const organizer = await signedInAs(app, 'organizer');
    const created = await organizer
      .post('/api/events')
      .send(iftarEvent())
      .expect(201);
    const setup = (created.body as Event).slots[0];
    const server = app.getHttpServer();

    const response = await request(server)
      .get(`/api/slots/${setup.id}/calendar.ics`)
      .expect(200);

    expect(response.headers['content-type']).toBe(
      'text/calendar; charset=utf-8',
    );
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename=community-iftar-setup.ics',
    );
    const utc = (iso: string) => iso.replace(/[-:]/g, '').replace('.000', '');
    expect(response.text).toContain(`DTSTART:${utc(setup.startsAt)}\r\n`);
    expect(response.text).toContain(`DTEND:${utc(setup.endsAt)}\r\n`);
    expect(response.text).toContain('SUMMARY:Setup – Community iftar\r\n');
    await request(server)
      .get('/api/slots/00000000-0000-4000-8000-000000000000/calendar.ics')
      .expect(404);
  });
});
