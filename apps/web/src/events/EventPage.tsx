import {
  Alert,
  Badge,
  Button,
  Card,
  CloseButton,
  Container,
  Dialog,
  Heading,
  HStack,
  Portal,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useNavigate, useParams } from 'react-router';
import { useCurrentUser } from '../auth/auth-queries.ts';
import { formatDateTimeRange, formatTimeRange } from '../lib/format.ts';
import { useDeleteEvent, useEvent } from './event-queries.ts';

export function EventPage() {
  const { eventId = '' } = useParams();
  const { data: user } = useCurrentUser();
  const { data: event, error, isPending } = useEvent(eventId);

  if (isPending) {
    return (
      <Container maxW="3xl" py="12">
        <Spinner />
      </Container>
    );
  }
  if (error) {
    return (
      <Container maxW="3xl" py="12">
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>{error.message}</Alert.Title>
        </Alert.Root>
      </Container>
    );
  }

  return (
    <Container maxW="3xl" py="10">
      <Stack gap="6">
        <Stack gap="2">
          <HStack justify="space-between" align="start">
            <Heading size="3xl">{event.title}</Heading>
            {user?.id === event.organizerId && (
              <DeleteEventButton eventId={event.id} />
            )}
          </HStack>
          <Text fontWeight="medium">
            {formatDateTimeRange(event.startsAt, event.endsAt)}
          </Text>
          <Text color="fg.muted">
            {event.location} · Organized by {event.organizerName}
          </Text>
        </Stack>
        {event.description && (
          <Text whiteSpace="pre-wrap">{event.description}</Text>
        )}

        <Stack gap="3">
          <Heading size="lg">Volunteer slots</Heading>
          {event.slots.map((slot) => (
            <Card.Root key={slot.id} size="sm">
              <Card.Body>
                <HStack justify="space-between">
                  <Stack gap="0">
                    <Text fontWeight="medium">{slot.title}</Text>
                    <Text textStyle="sm" color="fg.muted">
                      {formatTimeRange(slot.startsAt, slot.endsAt)}
                    </Text>
                  </Stack>
                  <Badge colorPalette="teal" size="lg">
                    {slot.capacity} {slot.capacity === 1 ? 'person' : 'people'}{' '}
                    needed
                  </Badge>
                </HStack>
              </Card.Body>
            </Card.Root>
          ))}
        </Stack>
      </Stack>
    </Container>
  );
}

function DeleteEventButton({ eventId }: { eventId: string }) {
  const navigate = useNavigate();
  const deleteEvent = useDeleteEvent();

  return (
    <Dialog.Root role="alertdialog">
      <Dialog.Trigger asChild>
        <Button variant="outline" colorPalette="red" size="sm">
          Delete
        </Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Delete this event?</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text>Its slots are deleted too. This can't be undone.</Text>
              {deleteEvent.error && (
                <Text color="fg.error" mt="2">
                  {deleteEvent.error.message}
                </Text>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.ActionTrigger asChild>
                <Button variant="outline">Cancel</Button>
              </Dialog.ActionTrigger>
              <Button
                colorPalette="red"
                loading={deleteEvent.isPending}
                onClick={() =>
                  deleteEvent.mutate(eventId, {
                    onSuccess: () => navigate('/'),
                  })
                }
              >
                Delete event
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
