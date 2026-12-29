import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderApp } from '../test/render-app.tsx';

describe('LoginPage', () => {
  it("shows the server's message when the email or password is wrong", async () => {
    fakeApi({
      'GET /api/auth/me': { status: 401 },
      'GET /api/events': { status: 200, body: [] },
      'POST /api/auth/login': {
        status: 401,
        body: { message: 'Email or password is incorrect', statusCode: 401 },
      },
    });
    renderApp('/login');

    await userEvent.type(
      await screen.findByLabelText('Email'),
      'sam@example.com',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'wrong password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('Email or password is incorrect'),
    ).toBeInTheDocument();
  });
});
