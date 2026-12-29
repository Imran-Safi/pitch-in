import {
  eventSchema,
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
