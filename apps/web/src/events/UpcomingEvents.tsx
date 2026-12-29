import {
  Alert,
  Card,
  Heading,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';
import { formatDateTimeRange } from '../lib/format.ts';
import { useUpcomingEvents } from './event-queries.ts';

export function UpcomingEvents() {
  const { data: events, error, isPending } = useUpcomingEvents();

  if (isPending) {
    return <Spinner />;
  }
  if (error) {
    return (
      <Alert.Root status="error">
        <Alert.Indicator />
        <Alert.Title>{error.message}</Alert.Title>
      </Alert.Root>
    );
  }
  if (events.length === 0) {
    return <Text color="fg.muted">No upcoming events yet.</Text>;
  }

  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
      {events.map((event) => (
        <LinkBox as="article" key={event.id}>
          <Card.Root h="full" _hover={{ borderColor: 'teal.solid' }}>
            <Card.Body gap="2">
              <Heading size="md">
                <LinkOverlay asChild>
                  <RouterLink to={`/events/${event.id}`}>
                    {event.title}
                  </RouterLink>
                </LinkOverlay>
              </Heading>
              <Text textStyle="sm" fontWeight="medium">
                {formatDateTimeRange(event.startsAt, event.endsAt)}
              </Text>
              <Stack gap="0" textStyle="sm" color="fg.muted">
                <Text>{event.location}</Text>
                <Text>
                  {event.spotsLeft === 0
                    ? 'All slots are full'
                    : `${event.spotsLeft} of ${event.volunteersNeeded} spots left across ${event.slotCount} ${event.slotCount === 1 ? 'slot' : 'slots'}`}
                </Text>
              </Stack>
            </Card.Body>
          </Card.Root>
        </LinkBox>
      ))}
    </SimpleGrid>
  );
}
