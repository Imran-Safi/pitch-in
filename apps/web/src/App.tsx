import { Badge, Container, Heading, Stack, Text } from '@chakra-ui/react';
import { healthSchema } from '@pitch-in/shared';
import { useQuery } from '@tanstack/react-query';
import { getJson } from './lib/api.ts';

export function App() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => getJson('/health', healthSchema),
  });

  const isUp = health.data?.database === 'up';

  return (
    <Container maxW="2xl" py="16">
      <Stack gap="4">
        <Heading size="3xl">Pitch In</Heading>
        <Text color="fg.muted">Volunteer sign-up for community events.</Text>
        <Text>
          API status:{' '}
          <Badge
            colorPalette={health.isPending ? 'gray' : isUp ? 'green' : 'red'}
          >
            {health.isPending ? 'checking' : isUp ? 'connected' : 'unavailable'}
          </Badge>
        </Text>
      </Stack>
    </Container>
  );
}
