import {
  Alert,
  Button,
  Card,
  Container,
  Heading,
  HStack,
  Link,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Navigate, Link as RouterLink } from 'react-router';
import { useCurrentUser } from '../auth/auth-queries.ts';
import { formatDateTimeRange } from '../lib/format.ts';
import { AddToCalendarButton } from './AddToCalendarButton.tsx';
import { useMyShifts } from './shift-queries.ts';

export function MyShiftsPage() {
  const { data: user, isPending: isUserPending } = useCurrentUser();
  const { data: shifts, error, isPending } = useMyShifts();

  if (isUserPending) {
    return null;
  }
  if (user?.role !== 'volunteer') {
    return <Navigate to="/" replace />;
  }

  return (
    <Container maxW="3xl" py="10">
      <Stack gap="6">
        <Heading size="2xl">My shifts</Heading>
        {isPending ? (
          <Spinner />
        ) : error ? (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{error.message}</Alert.Title>
          </Alert.Root>
        ) : shifts.length === 0 ? (
          <Stack gap="3" align="start">
            <Text color="fg.muted">
              You haven't signed up for any shifts yet.
            </Text>
            <Button asChild colorPalette="teal">
              <RouterLink to="/">Find an event</RouterLink>
            </Button>
          </Stack>
        ) : (
          <Stack gap="3">
            {shifts.map((shift) => (
              <Card.Root key={shift.slotId} size="sm">
                <Card.Body>
                  <HStack
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                    gap="3"
                  >
                    <Stack gap="1">
                      <Text fontWeight="medium">
                        {formatDateTimeRange(shift.startsAt, shift.endsAt)}
                      </Text>
                      <Text>
                        {shift.title} at{' '}
                        <Link asChild colorPalette="teal">
                          <RouterLink to={`/events/${shift.event.id}`}>
                            {shift.event.title}
                          </RouterLink>
                        </Link>
                      </Text>
                      <Text textStyle="sm" color="fg.muted">
                        {shift.event.location}
                      </Text>
                    </Stack>
                    <AddToCalendarButton slotId={shift.slotId} />
                  </HStack>
                </Card.Body>
              </Card.Root>
            ))}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
