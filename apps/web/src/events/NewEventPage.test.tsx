import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderApp } from '../test/render-app.tsx';

const organizer = {
  id: '0f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
  name: 'Sam Organizer',
  email: 'sam@example.com',
  role: 'organizer',
};

// A week from today, as the yyyy-mm-dd a date input holds.
const nextWeek = new Date(
  Date.now() + 7 * 24 * 60 * 60 * 1000,
).toLocaleDateString('en-CA');
const localIso = (time: string) =>
  new Date(`${nextWeek}T${time}`).toISOString();

const createdEvent = {
  id: '6a5b4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d',
  title: 'Community iftar',
  description: '',
  location: 'Main hall',
  startsAt: localIso('17:00'),
  endsAt: localIso('21:00'),
  organizerId: organizer.id,
  organizerName: organizer.name,
  slotCount: 1,
  volunteersNeeded: 6,
  spotsLeft: 6,
  slots: [
    {
      id: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
      title: 'Setup',
      startsAt: localIso('17:00'),
      endsAt: localIso('18:30'),
      capacity: 6,
      spotsLeft: 6,
    },
  ],
};

/** Date and time inputs only accept complete values, so set them in one change rather than typing. */
function setValue(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

async function fillEvent({ slotEnd }: { slotEnd: string }) {
  const event = within(await screen.findByRole('group', { name: 'Event' }));
  await userEvent.type(event.getByLabelText('Title'), 'Community iftar');
  await userEvent.type(event.getByLabelText('Location'), 'Main hall');
  setValue(event.getByLabelText('Date'), nextWeek);
  setValue(event.getByLabelText('Starts'), '17:00');
  setValue(event.getByLabelText('Ends'), '21:00');

  const slot = within(screen.getByRole('group', { name: 'Slot 1' }));
  await userEvent.type(slot.getByLabelText('What for'), 'Setup');
  setValue(slot.getByLabelText('Starts'), '17:00');
  setValue(slot.getByLabelText('Ends'), slotEnd);
  await userEvent.clear(slot.getByLabelText('People'));
  await userEvent.type(slot.getByLabelText('People'), '6');
}

describe('NewEventPage', () => {
  it('shows the shared time rules on the slot that breaks them, without sending', async () => {
    const fetchMock = fakeApi({
      'GET /api/auth/me': { status: 200, body: organizer },
    });
    renderApp('/events/new');

    await fillEvent({ slotEnd: '22:00' });
    await userEvent.click(screen.getByRole('button', { name: 'Post event' }));

    const slot = within(screen.getByRole('group', { name: 'Slot 1' }));
    expect(
      await slot.findByText('Slot must fit within the event times'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/events',
      expect.anything(),
    );
  });

  it('posts the event with times in UTC and opens its page', async () => {
    const fetchMock = fakeApi({
      'GET /api/auth/me': { status: 200, body: organizer },
      'POST /api/events': { status: 201, body: createdEvent },
      [`GET /api/events/${createdEvent.id}`]: {
        status: 200,
        body: createdEvent,
      },
      [`GET /api/events/${createdEvent.id}/signups`]: {
        status: 200,
        body: [{ slotId: createdEvent.slots[0].id, volunteers: [] }],
      },
    });
    renderApp('/events/new');

    await fillEvent({ slotEnd: '18:30' });
    await userEvent.click(screen.getByRole('button', { name: 'Post event' }));

    expect(
      await screen.findByRole('heading', { name: 'Community iftar' }),
    ).toBeInTheDocument();
    expect(screen.getByText('6 of 6 spots left')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          title: 'Community iftar',
          location: 'Main hall',
          description: '',
          startsAt: localIso('17:00'),
          endsAt: localIso('21:00'),
          slots: [
            {
              title: 'Setup',
              startsAt: localIso('17:00'),
              endsAt: localIso('18:30'),
              capacity: 6,
            },
          ],
        }),
      }),
    );
  });
});
