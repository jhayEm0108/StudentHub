import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../services/authContext';

export default function useRequireAuth() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  return loading;
}
