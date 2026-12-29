import type { Event, Shift } from '@pitch-in/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderApp } from '../test/render-app.tsx';

const volunteer = {
  id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
  name: 'Vic Volunteer',
  email: 'vic@example.com',
  role: 'volunteer',
};

const inTwoDays = (hour: number) => {
  const date = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

function iftarEvent(setupSpotsLeft: number): Event {
  return {
    id: '6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d',
    title: 'Community iftar',
    description: '',
    location: 'Main hall',
    startsAt: inTwoDays(17),
    endsAt: inTwoDays(21),
    organizerId: '0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
    organizerName: 'Sam Organizer',
    slotCount: 2,
    volunteersNeeded: 10,
    spotsLeft: setupSpotsLeft,
    slots: [
      {
        id: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
        title: 'Setup',
        startsAt: inTwoDays(17),
        endsAt: inTwoDays(18),
        capacity: 6,
        spotsLeft: setupSpotsLeft,
      },
      {
        id: '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f',
        title: 'Serving',
        startsAt: inTwoDays(18),
        endsAt: inTwoDays(21),
        capacity: 4,
        spotsLeft: 0,
      },
    ],
  };
}

const eventPath = '/api/events/6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d';
const setupSignupPath =
  '/api/slots/1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e/signup';

describe('EventPage for a volunteer', () => {
  it('signs up for a slot and shows the updated spots', async () => {
    let signedUp = false;
    const setupShift: Shift = {
      slotId: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
      title: 'Setup',
      startsAt: inTwoDays(17),
      endsAt: inTwoDays(18),
      event: {
        id: '6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d',
        title: 'Community iftar',
        location: 'Main hall',
      },
    };
    const fetchMock = fakeApi({
      'GET /api/auth/me': { status: 200, body: volunteer },
      [`GET ${eventPath}`]: () => ({
        status: 200,
        body: iftarEvent(signedUp ? 1 : 2),
      }),
      'GET /api/me/shifts': () => ({
        status: 200,
        body: signedUp ? [setupShift] : [],
      }),
      [`POST ${setupSignupPath}`]: () => {
        signedUp = true;
        return { status: 204 };
      },
    });
    renderApp('/events/6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d');

    const setup = within(await screen.findByRole('group', { name: 'Setup' }));
    expect(setup.getByText('2 of 6 spots left')).toBeInTheDocument();
    const serving = within(screen.getByRole('group', { name: 'Serving' }));
    expect(serving.getByText('Full')).toBeInTheDocument();
    expect(serving.getByRole('button', { name: 'Sign up' })).toBeDisabled();

    await userEvent.click(
      await setup.findByRole('button', { name: 'Sign up' }),
    );

    expect(await setup.findByText("You're signed up")).toBeInTheDocument();
    expect(setup.getByText('1 of 6 spots left')).toBeInTheDocument();
    expect(setup.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(
      setup.getByRole('link', { name: 'Add to calendar' }),
    ).toHaveAttribute(
      'href',
      `${setupSignupPath.replace('/signup', '')}/calendar.ics`,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      setupSignupPath,
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('explains when someone else took the last spot first', async () => {
    let lastSpotTaken = false;
    fakeApi({
      'GET /api/auth/me': { status: 200, body: volunteer },
      [`GET ${eventPath}`]: () => ({
        status: 200,
        body: iftarEvent(lastSpotTaken ? 0 : 1),
      }),
      'GET /api/me/shifts': { status: 200, body: [] },
      [`POST ${setupSignupPath}`]: () => {
        lastSpotTaken = true;
        return {
          status: 409,
          body: { message: 'This slot is full', statusCode: 409 },
        };
      },
    });
    renderApp('/events/6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d');

    const setup = within(await screen.findByRole('group', { name: 'Setup' }));
    await userEvent.click(
      await setup.findByRole('button', { name: 'Sign up' }),
    );

    expect(await setup.findByText('This slot is full')).toBeInTheDocument();
    expect(await setup.findByText('Full')).toBeInTheDocument();
  });
});

describe('EventPage for its organizer', () => {
  it('lists who signed up under each slot, with a link to email them', async () => {
    const event = iftarEvent(2);
    fakeApi({
      'GET /api/auth/me': {
        status: 200,
        body: {
          id: event.organizerId,
          name: 'Sam Organizer',
          email: 'sam@example.com',
          role: 'organizer',
        },
      },
      [`GET ${eventPath}`]: { status: 200, body: event },
      [`GET ${eventPath}/signups`]: {
        status: 200,
        body: [
          {
            slotId: event.slots[0].id,
            volunteers: [
              { name: 'Ada', email: 'ada@example.com' },
              { name: 'Grace', email: 'grace@example.com' },
            ],
          },
          { slotId: event.slots[1].id, volunteers: [] },
        ],
      },
    });
    renderApp(`/events/${event.id}`);

    const setup = within(await screen.findByRole('group', { name: 'Setup' }));
    expect(await setup.findByText('Ada, Grace')).toBeInTheDocument();
    expect(setup.getByRole('link', { name: 'Email all' })).toHaveAttribute(
      'href',
      'mailto:?bcc=ada%40example.com,grace%40example.com&subject=Setup',
    );
    const serving = within(screen.getByRole('group', { name: 'Serving' }));
    expect(serving.getByText('No one has signed up yet.')).toBeInTheDocument();
    expect(
      serving.queryByRole('button', { name: 'Sign up' }),
    ).not.toBeInTheDocument();
  });
});
