import type { RouteObject } from 'react-router';
import { LoginPage } from './auth/LoginPage.tsx';
import { RegisterPage } from './auth/RegisterPage.tsx';
import { EventPage } from './events/EventPage.tsx';
import { NewEventPage } from './events/NewEventPage.tsx';
import { HomePage } from './HomePage.tsx';
import { Layout } from './Layout.tsx';
import { MyShiftsPage } from './shifts/MyShiftsPage.tsx';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'events/new', element: <NewEventPage /> },
      { path: 'events/:eventId', element: <EventPage /> },
      { path: 'shifts', element: <MyShiftsPage /> },
    ],
  },
];
