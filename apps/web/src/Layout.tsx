import {
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Link,
  Spacer,
  Text,
} from '@chakra-ui/react';
import { Outlet, Link as RouterLink, useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from './auth/auth-queries.ts';

export function Layout() {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <Box minH="100dvh" bg="bg.subtle">
      <Box as="header" bg="bg" borderBottomWidth="1px">
        <Container maxW="5xl">
          <Flex h="14" align="center">
            <Link asChild fontWeight="bold" fontSize="lg" unstyled>
              <RouterLink to="/">Pitch In</RouterLink>
            </Link>
            <Spacer />
            {user ? (
              <HStack gap="3">
                {user.role === 'volunteer' && (
                  <Button asChild size="sm" variant="ghost">
                    <RouterLink to="/shifts">My shifts</RouterLink>
                  </Button>
                )}
                <Text textStyle="sm" color="fg.muted">
                  {user.name}
                </Text>
                <Button
                  size="sm"
                  variant="outline"
                  loading={logout.isPending}
                  onClick={() =>
                    logout.mutate(undefined, { onSuccess: () => navigate('/') })
                  }
                >
                  Sign out
                </Button>
              </HStack>
            ) : (
              <HStack gap="2">
                <Button asChild size="sm" variant="ghost">
                  <RouterLink to="/login">Sign in</RouterLink>
                </Button>
                <Button asChild size="sm" colorPalette="teal">
                  <RouterLink to="/register">Sign up</RouterLink>
                </Button>
              </HStack>
            )}
          </Flex>
        </Container>
      </Box>
      <Box as="main">
        <Outlet />
      </Box>
    </Box>
  );
}
