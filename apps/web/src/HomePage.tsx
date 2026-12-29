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

export function HomePage() {
  const { data: user } = useCurrentUser();

  if (user) {
    return (
      <Container maxW="5xl" py="12">
        <Stack gap="2">
          <Heading size="2xl">Welcome, {user.name}</Heading>
          <Text color="fg.muted">
            You're signed in as{' '}
            {user.role === 'organizer' ? 'an organizer' : 'a volunteer'}.
          </Text>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxW="5xl" py="20">
      <Stack gap="5" maxW="xl">
        <Heading size="4xl">Many hands make light work.</Heading>
        <Text fontSize="lg" color="fg.muted">
          Organizers post events with volunteer slots. Volunteers pick a shift,
          get a reminder, and show up.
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
    </Container>
  );
}
