import {
  Alert,
  Box,
  Button,
  Card,
  Container,
  Field,
  Fieldset,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { createEventSchema } from '@pitch-in/shared';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router';
import { useCurrentUser } from '../auth/auth-queries.ts';
import {
  emptySlot,
  eventFormSchema,
  formFieldFor,
  toCreateEventInput,
  type EventFormValues,
} from './event-form.ts';
import { useCreateEvent } from './event-queries.ts';

export function NewEventPage() {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) {
    return null;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'organizer') {
    return (
      <Container maxW="2xl" py="12">
        <Alert.Root status="info">
          <Alert.Indicator />
          <Alert.Title>Only organizer accounts can post events.</Alert.Title>
        </Alert.Root>
      </Container>
    );
  }
  return <NewEventForm />;
}

function NewEventForm() {
  const navigate = useNavigate();
  const createEvent = useCreateEvent();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '',
      location: '',
      description: '',
      date: '',
      startTime: '',
      endTime: '',
      slots: [emptySlot],
    },
  });
  const slots = useFieldArray({ control, name: 'slots' });

  const onSubmit = handleSubmit((values) => {
    const input = toCreateEventInput(values);
    // The form has checked each field; the shared schema adds the rules that compare times,
    // such as "slot must fit within the event". Its errors are shown on the matching inputs.
    const result = createEventSchema.safeParse(input);
    if (!result.success) {
      for (const issue of result.error.issues) {
        setError(formFieldFor(issue.path) as FieldPath<EventFormValues>, {
          message: issue.message,
        });
      }
      return;
    }
    createEvent.mutate(input, {
      onSuccess: (event) => navigate(`/events/${event.id}`),
    });
  });

  return (
    <Container maxW="3xl" py="10">
      <form onSubmit={onSubmit} noValidate>
        <Stack gap="6">
          <Heading size="2xl">New event</Heading>
          {createEvent.error && (
            <Alert.Root status="error">
              <Alert.Indicator />
              <Alert.Title>{createEvent.error.message}</Alert.Title>
            </Alert.Root>
          )}

          <Card.Root>
            <Card.Body>
              <Fieldset.Root>
                <Fieldset.Legend>Event</Fieldset.Legend>
                <Fieldset.Content>
                  <Field.Root invalid={!!errors.title}>
                    <Field.Label>Title</Field.Label>
                    <Input
                      placeholder="Community iftar"
                      {...register('title')}
                    />
                    <Field.ErrorText>{errors.title?.message}</Field.ErrorText>
                  </Field.Root>
                  <Field.Root invalid={!!errors.location}>
                    <Field.Label>Location</Field.Label>
                    <Input placeholder="Main hall" {...register('location')} />
                    <Field.ErrorText>
                      {errors.location?.message}
                    </Field.ErrorText>
                  </Field.Root>
                  <Field.Root invalid={!!errors.description}>
                    <Field.Label>Description</Field.Label>
                    <Textarea rows={3} {...register('description')} />
                    <Field.HelperText>Optional</Field.HelperText>
                    <Field.ErrorText>
                      {errors.description?.message}
                    </Field.ErrorText>
                  </Field.Root>
                  <Grid
                    templateColumns={{ base: '1fr', sm: '1fr 8.5rem 8.5rem' }}
                    gap="4"
                  >
                    <Field.Root invalid={!!errors.date}>
                      <Field.Label>Date</Field.Label>
                      <Input type="date" {...register('date')} />
                      <Field.ErrorText>{errors.date?.message}</Field.ErrorText>
                    </Field.Root>
                    <Field.Root invalid={!!errors.startTime}>
                      <Field.Label>Starts</Field.Label>
                      <Input type="time" {...register('startTime')} />
                      <Field.ErrorText>
                        {errors.startTime?.message}
                      </Field.ErrorText>
                    </Field.Root>
                    <Field.Root invalid={!!errors.endTime}>
                      <Field.Label>Ends</Field.Label>
                      <Input type="time" {...register('endTime')} />
                      <Field.ErrorText>
                        {errors.endTime?.message}
                      </Field.ErrorText>
                    </Field.Root>
                  </Grid>
                </Fieldset.Content>
              </Fieldset.Root>
            </Card.Body>
          </Card.Root>

          <Card.Root>
            <Card.Body>
              <Fieldset.Root
                invalid={!!errors.slots?.root || !!errors.slots?.message}
              >
                <Fieldset.Legend>Volunteer slots</Fieldset.Legend>
                <Fieldset.HelperText>
                  What you need help with, when, and how many people.
                </Fieldset.HelperText>
                <Fieldset.Content>
                  {slots.fields.map((slot, index) => {
                    const slotErrors = errors.slots?.[index];
                    return (
                      <Box
                        key={slot.id}
                        borderWidth="1px"
                        rounded="md"
                        p="4"
                        role="group"
                        aria-label={`Slot ${index + 1}`}
                      >
                        <HStack justify="space-between" mb="3">
                          <Text fontWeight="medium">Slot {index + 1}</Text>
                          {slots.fields.length > 1 && (
                            <IconButton
                              aria-label={`Remove slot ${index + 1}`}
                              size="xs"
                              variant="ghost"
                              onClick={() => slots.remove(index)}
                            >
                              ✕
                            </IconButton>
                          )}
                        </HStack>
                        <Grid
                          templateColumns={{
                            base: '1fr',
                            // Fixed widths so time inputs show "--:-- PM" in full.
                            sm: '1fr 8.5rem 8.5rem 5rem',
                          }}
                          gap="3"
                        >
                          <Field.Root invalid={!!slotErrors?.title}>
                            <Field.Label>What for</Field.Label>
                            <Input
                              placeholder="Setup"
                              {...register(`slots.${index}.title`)}
                            />
                            <Field.ErrorText>
                              {slotErrors?.title?.message}
                            </Field.ErrorText>
                          </Field.Root>
                          <Field.Root invalid={!!slotErrors?.startTime}>
                            <Field.Label>Starts</Field.Label>
                            <Input
                              type="time"
                              {...register(`slots.${index}.startTime`)}
                            />
                            <Field.ErrorText>
                              {slotErrors?.startTime?.message}
                            </Field.ErrorText>
                          </Field.Root>
                          <Field.Root invalid={!!slotErrors?.endTime}>
                            <Field.Label>Ends</Field.Label>
                            <Input
                              type="time"
                              {...register(`slots.${index}.endTime`)}
                            />
                            <Field.ErrorText>
                              {slotErrors?.endTime?.message}
                            </Field.ErrorText>
                          </Field.Root>
                          <Field.Root invalid={!!slotErrors?.capacity}>
                            <Field.Label>People</Field.Label>
                            <Input
                              type="number"
                              min={1}
                              {...register(`slots.${index}.capacity`, {
                                valueAsNumber: true,
                              })}
                            />
                            <Field.ErrorText>
                              {slotErrors?.capacity?.message}
                            </Field.ErrorText>
                          </Field.Root>
                        </Grid>
                      </Box>
                    );
                  })}
                  <Fieldset.ErrorText>
                    {errors.slots?.message ?? errors.slots?.root?.message}
                  </Fieldset.ErrorText>
                  <Button
                    alignSelf="start"
                    variant="outline"
                    size="sm"
                    onClick={() => slots.append(emptySlot)}
                  >
                    Add a slot
                  </Button>
                </Fieldset.Content>
              </Fieldset.Root>
            </Card.Body>
          </Card.Root>

          <Button
            type="submit"
            colorPalette="teal"
            alignSelf="end"
            loading={createEvent.isPending}
          >
            Post event
          </Button>
        </Stack>
      </form>
    </Container>
  );
}
