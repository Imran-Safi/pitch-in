import {
  eventSchema,
  eventSignupsSchema,
  eventSummarySchema,
  type CreateEventInput,
} from '@pitch-in/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, getJson, postJson } from '../lib/api.ts';

const eventKeys = {
  upcoming: ['events', 'upcoming'] as const,
  detail: (id: string) => ['events', id] as const,
};

export function useUpcomingEvents() {
  return useQuery({
    queryKey: eventKeys.upcoming,
    queryFn: () => getJson('/events', eventSummarySchema.array()),
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => getJson(`/events/${id}`, eventSchema),
  });
}

/** Who signed up for each slot. Only the event's organizer may fetch this, so pass `enabled` for them only. */
export function useEventSignups(id: string, enabled: boolean) {
  return useQuery({
    // Under the event's key, so sign-up changes that refetch ['events'] refresh this too.
    queryKey: [...eventKeys.detail(id), 'signups'],
    queryFn: () => getJson(`/events/${id}/signups`, eventSignupsSchema),
    enabled,
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInput) =>
      postJson('/events', input, eventSchema),
    onSuccess: (event) => {
      queryClient.setQueryData(eventKeys.detail(event.id), event);
      return queryClient.invalidateQueries({ queryKey: eventKeys.upcoming });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del(`/events/${id}`),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: eventKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: eventKeys.upcoming });
    },
  });
}
