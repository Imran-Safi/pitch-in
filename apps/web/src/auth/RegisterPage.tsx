import {
  Button,
  Field,
  HStack,
  Input,
  Link,
  RadioCard,
  Stack,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, roleSchema, type Role } from '@pitch-in/shared';
import { Controller, useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router';
import { AuthCard } from './AuthCard.tsx';
import { useRegister } from './auth-queries.ts';

const roleOptions: { value: Role; title: string; description: string }[] = [
  {
    value: 'volunteer',
    title: 'Volunteer',
    description: 'Sign up for shifts',
  },
  {
    value: 'organizer',
    title: 'Organizer',
    description: 'Post events and slots',
  },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const registerUser = useRegister();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'volunteer' as Role,
    },
  });

  const onSubmit = handleSubmit((values) =>
    registerUser.mutate(values, { onSuccess: () => navigate('/') }),
  );

  return (
    <AuthCard
      title="Create an account"
      error={registerUser.error?.message}
      footer={
        <>
          Already have an account?{' '}
          <Link asChild colorPalette="teal">
            <RouterLink to="/login">Sign in</RouterLink>
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Stack gap="4">
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <RadioCard.Root
                name={field.name}
                value={field.value}
                onValueChange={({ value }) =>
                  field.onChange(roleSchema.parse(value))
                }
                colorPalette="teal"
              >
                <RadioCard.Label>I want to join as</RadioCard.Label>
                <HStack align="stretch">
                  {roleOptions.map((option) => (
                    <RadioCard.Item key={option.value} value={option.value}>
                      <RadioCard.ItemHiddenInput onBlur={field.onBlur} />
                      <RadioCard.ItemControl>
                        <RadioCard.ItemContent>
                          <RadioCard.ItemText>
                            {option.title}
                          </RadioCard.ItemText>
                          <RadioCard.ItemDescription>
                            {option.description}
                          </RadioCard.ItemDescription>
                        </RadioCard.ItemContent>
                        <RadioCard.ItemIndicator />
                      </RadioCard.ItemControl>
                    </RadioCard.Item>
                  ))}
                </HStack>
              </RadioCard.Root>
            )}
          />
          <Field.Root invalid={!!errors.name}>
            <Field.Label>Name</Field.Label>
            <Input autoComplete="name" {...register('name')} />
            <Field.ErrorText>{errors.name?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={!!errors.email}>
            <Field.Label>Email</Field.Label>
            <Input type="email" autoComplete="email" {...register('email')} />
            <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={!!errors.password}>
            <Field.Label>Password</Field.Label>
            <Input
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
            <Field.HelperText>At least 8 characters</Field.HelperText>
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Button
            type="submit"
            colorPalette="teal"
            loading={registerUser.isPending}
          >
            Create account
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
