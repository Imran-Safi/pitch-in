import {
  Button,
  Container,
  Heading,
  HStack,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';
import { useCurrentUser } from './auth/auth-queries.ts';
import { UpcomingEvents } from './events/UpcomingEvents.tsx';

export function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <Container maxW="5xl" py="12">
      <Stack gap="10">
        {user ? (
          <HStack justify="space-between" align="end" wrap="wrap" gap="4">
            <Stack gap="1">
              <Heading size="2xl">Welcome, {user.name}</Heading>
              <Text color="fg.muted">
                {user.role === 'organizer'
                  ? 'Post an event and the slots you need help with.'
                  : 'Pick an event below and see where you can help.'}
              </Text>
            </Stack>
            {user.role === 'organizer' && (
              <Button asChild colorPalette="teal">
                <RouterLink to="/events/new">New event</RouterLink>
              </Button>
            )}
          </HStack>
        ) : (
          <Stack gap="5" maxW="xl" py="8">
            <Heading size="4xl">Many hands make light work.</Heading>
            <Text fontSize="lg" color="fg.muted">
              Organizers post events with volunteer slots. Volunteers pick a
              shift and keep track of where they're needed.
            </Text>
            <HStack>
              <Button asChild colorPalette="teal" size="lg">
                <RouterLink to="/register">Get started</RouterLink>
              </Button>
              <Button asChild variant="outline" size="lg">
                <RouterLink to="/login">Sign in</RouterLink>
              </Button>
            </HStack>
          </Stack>
        )}

        <Stack gap="4">
          <Heading size="xl">Upcoming events</Heading>
          <UpcomingEvents />
        </Stack>
      </Stack>
    </Container>
  );
}
