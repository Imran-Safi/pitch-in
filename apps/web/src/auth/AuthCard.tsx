import { Alert, Card, Container, Heading, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';

type AuthCardProps = {
  title: string;
  error?: string;
  footer: ReactNode;
  children: ReactNode;
};

export function AuthCard({ title, error, footer, children }: AuthCardProps) {
  return (
    <Container maxW="md" py="12">
      <Card.Root>
        <Card.Header>
          <Heading size="xl">{title}</Heading>
        </Card.Header>
        <Card.Body gap="4">
          {error && (
            <Alert.Root status="error">
              <Alert.Indicator />
              <Alert.Title>{error}</Alert.Title>
            </Alert.Root>
          )}
          {children}
        </Card.Body>
        <Card.Footer>
          <Text color="fg.muted" textStyle="sm">
            {footer}
          </Text>
        </Card.Footer>
      </Card.Root>
    </Container>
  );
}
