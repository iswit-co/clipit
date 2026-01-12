import { useQuery } from '@tanstack/react-query';
import { NewStore } from '@/components/new-stores-section';

export function useStores() {
  const { 
    data: newStores,
    isLoading,
    isError,
  } = useQuery<NewStore[]>({
    queryKey: ['/api/stores/new'],
  });
  
  return {
    newStores,
    isLoading,
    isError,
  };
}
