import { useQuery } from '@apollo/client/react';
import { Navigate } from 'react-router-dom';
import { Center, Loader } from '@mantine/core';
import { GET_ME } from '../../graphql/queries';

interface AdminRouteProps {
  children: React.ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { data, loading } = useQuery(GET_ME);
  const me = (data as any)?.me;

  if (loading) {
    return (
      <Center h="60vh">
        <Loader size="lg" color="brand" />
      </Center>
    );
  }

  if (me?.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
