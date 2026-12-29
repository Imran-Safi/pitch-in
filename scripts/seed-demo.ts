/**
 * Fills a running local API with demo events, for trying the app and taking screenshots.
 *
 *   npm run dev    # in one terminal
 *   npm run seed   # in another
 *
 * It goes through the public API, like the web app does. Running it again deletes the demo organizer's
 * events and posts them afresh. Every demo account uses DEMO_PASSWORD; they are for local use only.
 */
import type { CreateEventInput, Event, EventSummary } from '@pitch-in/shared';

const API_URL = process.env.API_URL ?? 'http://localhost:3000/api';
const DEMO_PASSWORD = 'pitchin-demo-2026';
const HELPER_COUNT = 12;

type Session = { cookie: string };

async function call(
  session: Session,
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: session.cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) {
    session.cookie = setCookie.split(';')[0];
  }
  return response;
}

async function expectOk(response: Response, action: string): Promise<void> {
  if (!response.ok) {
    throw new Error(
      `${action} failed: ${response.status} ${await response.text()}`,
    );
  }
}

/** Signs up, or signs in if the account already exists from an earlier run. */
async function demoAccount(
  name: string,
  email: string,
  role: 'organizer' | 'volunteer',
): Promise<Session> {
  const session: Session = { cookie: '' };
  const registered = await call(session, 'POST', '/auth/register', {
    name,
    email,
    password: DEMO_PASSWORD,
    role,
  });
  if (registered.status === 409) {
    await expectOk(
      await call(session, 'POST', '/auth/login', {
        email,
        password: DEMO_PASSWORD,
      }),
      `Signing in ${email}`,
    );
  } else {
    await expectOk(registered, `Signing up ${email}`);
  }
  return session;
}

/** A local time `days` from today. */
function at(days: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

type DemoSlot = {
  title: string;
  start: [number, number];
  end: [number, number];
  capacity: number;
  /** How many helper accounts take a spot. */
  taken: number;
  demoVolunteerJoins?: boolean;
};

type DemoEvent = {
  title: string;
  location: string;
  description: string;
  inDays: number;
  start: [number, number];
  end: [number, number];
  slots: DemoSlot[];
};

const demoEvents: DemoEvent[] = [
  {
    title: 'Riverside park clean-up',
    location: 'Riverside Park, north entrance',
    description:
      'Gloves, bags and grabbers provided. Wear shoes you do not mind getting muddy.',
    inDays: 3,
    start: [9, 0],
    end: [12, 0],
    slots: [
      {
        title: 'Litter pick',
        start: [9, 0],
        end: [12, 0],
        capacity: 12,
        taken: 7,
        demoVolunteerJoins: true,
      },
      {
        title: 'Supplies table',
        start: [8, 30],
        end: [12, 0],
        capacity: 2,
        taken: 2,
      },
    ],
  },
  {
    title: 'Community iftar',
    location: 'Main hall',
    description:
      'Dinner for about 200 guests. Arrive ten minutes early for a quick briefing.',
    inDays: 6,
    start: [17, 0],
    end: [21, 30],
    slots: [
      { title: 'Setup', start: [17, 0], end: [18, 30], capacity: 6, taken: 4 },
      {
        title: 'Serving',
        start: [18, 30],
        end: [20, 30],
        capacity: 10,
        taken: 10,
      },
      {
        title: 'Clean-up',
        start: [20, 30],
        end: [21, 30],
        capacity: 6,
        taken: 1,
        demoVolunteerJoins: true,
      },
    ],
  },
  {
    title: 'Food bank sorting day',
    location: 'Eastside Food Bank warehouse',
    description:
      'Sort donations by date and pack family boxes. Closed-toe shoes required.',
    inDays: 10,
    start: [10, 0],
    end: [14, 0],
    slots: [
      {
        title: 'Morning sorting',
        start: [10, 0],
        end: [12, 0],
        capacity: 8,
        taken: 3,
      },
      {
        title: 'Afternoon packing',
        start: [12, 0],
        end: [14, 0],
        capacity: 8,
        taken: 0,
      },
    ],
  },
  {
    title: 'Charity 5K water stations',
    location: 'Lakeside Trail',
    description: 'Hand out water and cheer runners on. Bring a hat.',
    inDays: 13,
    start: [7, 0],
    end: [11, 0],
    slots: [
      {
        title: 'Water station, mile 1',
        start: [7, 0],
        end: [10, 0],
        capacity: 5,
        taken: 2,
      },
      {
        title: 'Finish line',
        start: [8, 0],
        end: [11, 0],
        capacity: 4,
        taken: 1,
      },
    ],
  },
];

function toInput(event: DemoEvent): CreateEventInput {
  const day = (time: [number, number]) => at(event.inDays, time[0], time[1]);
  // Slots may start before the event's public start (e.g. setup), so the event spans all of them.
  const starts = [event.start, ...event.slots.map((slot) => slot.start)]
    .map(day)
    .sort();
  const ends = [event.end, ...event.slots.map((slot) => slot.end)]
    .map(day)
    .sort();
  return {
    title: event.title,
    location: event.location,
    description: event.description,
    startsAt: starts[0],
    endsAt: ends[ends.length - 1],
    slots: event.slots.map((slot) => ({
      title: slot.title,
      startsAt: day(slot.start),
      endsAt: day(slot.end),
      capacity: slot.capacity,
    })),
  };
}

async function main(): Promise<void> {
  const organizer = await demoAccount(
    'Demo Organizer',
    'demo.organizer@example.com',
    'organizer',
  );
  const demoVolunteer = await demoAccount(
    'Demo Volunteer',
    'demo.volunteer@example.com',
    'volunteer',
  );
  const helpers = await Promise.all(
    Array.from({ length: HELPER_COUNT }, (_, index) =>
      demoAccount(
        `Helper ${index + 1}`,
        `helper${index + 1}@example.com`,
        'volunteer',
      ),
    ),
  );

  const listed = await call(organizer, 'GET', '/events');
  await expectOk(listed, 'Listing events');
  const previous = ((await listed.json()) as EventSummary[]).filter(
    (event) => event.organizerName === 'Demo Organizer',
  );
  for (const event of previous) {
    await expectOk(
      await call(organizer, 'DELETE', `/events/${event.id}`),
      `Deleting ${event.title}`,
    );
  }

  for (const demoEvent of demoEvents) {
    const created = await call(
      organizer,
      'POST',
      '/events',
      toInput(demoEvent),
    );
    await expectOk(created, `Posting ${demoEvent.title}`);
    const event = (await created.json()) as Event;

    for (const demoSlot of demoEvent.slots) {
      const slot = event.slots.find(
        (candidate) => candidate.title === demoSlot.title,
      );
      if (!slot) {
        throw new Error(`Slot ${demoSlot.title} missing from ${event.title}`);
      }
      const volunteers = helpers.slice(0, demoSlot.taken);
      if (demoSlot.demoVolunteerJoins) {
        volunteers.push(demoVolunteer);
      }
      for (const volunteer of volunteers) {
        await expectOk(
          await call(volunteer, 'POST', `/slots/${slot.id}/signup`),
          `Signing up for ${slot.title}`,
        );
      }
    }
    console.log(`Posted ${event.title}`);
  }

  console.log(
    `\nDone. Sign in as demo.organizer@example.com or demo.volunteer@example.com (password: ${DEMO_PASSWORD}).`,
  );
}

await main();
