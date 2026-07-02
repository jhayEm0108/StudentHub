import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';

export default function AssignmentDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (id) {
      router.replace(`/assignments/${id}/submissions`);
    }
  }, [id, router]);

  return null;
}
