import { Button } from '@chakra-ui/react';

/** Downloads the shift as a .ics file, which calendar apps open as a new event. */
export function AddToCalendarButton({ slotId }: { slotId: string }) {
  return (
    <Button asChild size="sm" variant="outline">
      <a href={`/api/slots/${slotId}/calendar.ics`} download>
        Add to calendar
      </a>
    </Button>
  );
}
