import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderApp } from '../test/render-app.tsx';

const signedOut = {
  'GET /api/auth/me': { status: 401 },
  'GET /api/events': { status: 200, body: [] },
};

describe('RegisterPage', () => {
  it('shows field errors and sends nothing when the form is incomplete', async () => {
    const fetchMock = fakeApi(signedOut);
    renderApp('/register');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Create account' }),
    );

    expect(await screen.findByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/auth/register',
      expect.anything(),
    );
  });

  it('creates an organizer account and lands on the welcome page', async () => {
    const fetchMock = fakeApi({
      ...signedOut,
      'POST /api/auth/register': {
        status: 201,
        body: {
          id: '5b1f2c3e-8d4a-4f6b-9c7e-1a2b3c4d5e6f',
          name: 'Sam Organizer',
          email: 'sam@example.com',
          role: 'organizer',
        },
      },
    });
    renderApp('/register');

    await userEvent.click(await screen.findByLabelText(/Organizer/));
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Organizer');
    await userEvent.type(screen.getByLabelText('Email'), ' Sam@Example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'long enough');
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Sam Organizer' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Sam Organizer',
          email: 'sam@example.com',
          password: 'long enough',
          role: 'organizer',
        }),
      }),
    );
  });
});
