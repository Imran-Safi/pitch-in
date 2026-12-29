import { shiftSchema } from '@pitch-in/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../auth/auth-queries.ts';
import { del, getJson, post } from '../lib/api.ts';

const myShiftsKey = ['my-shifts'] as const;

/** The signed-in volunteer's upcoming shifts. Not fetched for organizers or signed-out visitors. */
export function useMyShifts() {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: myShiftsKey,
    queryFn: () => getJson('/me/shifts', shiftSchema.array()),
    enabled: user?.role === 'volunteer',
  });
}

/** Signing up or cancelling changes spots left on events and the volunteer's shifts, so both are refetched. */
function useRefreshAfterSignupChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['events'] }),
      queryClient.invalidateQueries({ queryKey: myShiftsKey }),
    ]);
}

export function useSignUp() {
  const refresh = useRefreshAfterSignupChange();
  return useMutation({
    mutationFn: (slotId: string) => post(`/slots/${slotId}/signup`),
    onSuccess: refresh,
    // A failed sign-up usually means someone else just took the last spot, so show the latest counts.
    onError: refresh,
  });
}

export function useCancelSignup() {
  const refresh = useRefreshAfterSignupChange();
  return useMutation({
    mutationFn: (slotId: string) => del(`/slots/${slotId}/signup`),
    onSuccess: refresh,
  });
}
