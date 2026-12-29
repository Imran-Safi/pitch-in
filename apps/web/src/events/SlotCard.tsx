import {
  Badge,
  Box,
  Button,
  Card,
  HStack,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react';
import type { EventSignups, Slot } from '@pitch-in/shared';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useCurrentUser } from '../auth/auth-queries.ts';
import { formatTimeRange } from '../lib/format.ts';
import { AddToCalendarButton } from '../shifts/AddToCalendarButton.tsx';
import {
  useCancelSignup,
  useMyShifts,
  useSignUp,
} from '../shifts/shift-queries.ts';

type Volunteer = EventSignups[number]['volunteers'][number];

type SlotCardProps = {
  slot: Slot;
  /** Who signed up. Only passed for the event's organizer. */
  volunteers?: Volunteer[];
};

export function SlotCard({ slot, volunteers }: SlotCardProps) {
  return (
    <Card.Root size="sm" role="group" aria-label={slot.title}>
      <Card.Body>
        <HStack justify="space-between" align="center" wrap="wrap" gap="3">
          <Stack gap="1">
            <Text fontWeight="medium">{slot.title}</Text>
            <Text textStyle="sm" color="fg.muted">
              {formatTimeRange(slot.startsAt, slot.endsAt)}
            </Text>
          </Stack>
          <HStack gap="3">
            <SpotsBadge slot={slot} />
            <SlotAction slot={slot} />
          </HStack>
        </HStack>
        {volunteers && <SlotVolunteers slot={slot} volunteers={volunteers} />}
      </Card.Body>
    </Card.Root>
  );
}

function SlotVolunteers({
  slot,
  volunteers,
}: {
  slot: Slot;
  volunteers: Volunteer[];
}) {
  // Bcc keeps volunteers' addresses hidden from each other.
  const emailAll = `mailto:?bcc=${volunteers
    .map((volunteer) => encodeURIComponent(volunteer.email))
    .join(',')}&subject=${encodeURIComponent(slot.title)}`;

  return (
    <Box mt="3" pt="3" borderTopWidth="1px" textStyle="sm">
      {volunteers.length === 0 ? (
        <Text color="fg.muted">No one has signed up yet.</Text>
      ) : (
        <HStack justify="space-between" align="start" gap="4">
          <Text>
            <Text as="span" color="fg.muted">
              Signed up:{' '}
            </Text>
            {volunteers.map((volunteer) => volunteer.name).join(', ')}
          </Text>
          <Link href={emailAll} colorPalette="teal" flexShrink={0}>
            Email all
          </Link>
        </HStack>
      )}
    </Box>
  );
}

function SpotsBadge({ slot }: { slot: Slot }) {
  if (slot.spotsLeft === 0) {
    return <Badge colorPalette="gray">Full</Badge>;
  }
  return (
    <Badge colorPalette="teal">
      {slot.spotsLeft} of {slot.capacity} spots left
    </Badge>
  );
}

function SlotAction({ slot }: { slot: Slot }) {
  const { data: user } = useCurrentUser();
  const { data: shifts } = useMyShifts();
  const signUp = useSignUp();
  const cancel = useCancelSignup();
  // Read the clock once per mount so re-renders agree on whether the slot has started.
  const [now] = useState(Date.now);

  if (!user) {
    return (
      <Button asChild size="sm" variant="outline">
        <RouterLink to="/login">Sign in to volunteer</RouterLink>
      </Button>
    );
  }
  if (user.role !== 'volunteer') {
    return null;
  }

  const isSignedUp = shifts?.some((shift) => shift.slotId === slot.id);
  const hasStarted = new Date(slot.startsAt).getTime() <= now;
  const error = signUp.error ?? cancel.error;

  return (
    <Stack gap="1" align="end">
      {isSignedUp ? (
        <HStack gap="2">
          <Text textStyle="sm" color="teal.fg" fontWeight="medium">
            You're signed up
          </Text>
          <AddToCalendarButton slotId={slot.id} />
          <Button
            size="sm"
            variant="outline"
            loading={cancel.isPending}
            disabled={hasStarted}
            onClick={() => cancel.mutate(slot.id)}
          >
            Cancel
          </Button>
        </HStack>
      ) : (
        <Button
          size="sm"
          colorPalette="teal"
          loading={signUp.isPending}
          disabled={slot.spotsLeft === 0 || hasStarted || !shifts}
          onClick={() => signUp.mutate(slot.id)}
        >
          Sign up
        </Button>
      )}
      {error && (
        <Text textStyle="xs" color="fg.error">
          {error.message}
        </Text>
      )}
    </Stack>
  );
}
