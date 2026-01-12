import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';



interface User {
  id: number;
  username: string;
  email: string | null;
  profileImage: string | null;
  membershipType: string | null;
  membershipExpiry: Date | null;
  points: number;
  totalUploads: number;
  totalLikes: number;
  totalSaved: number;
}

export function useAuth() {
  const queryClient = useQueryClient();
  
  const { data: user, isLoading, error, refetch } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      // Google 로그아웃 처리
      try {
        const googleObj = (window as any).google;
        if (googleObj && googleObj.accounts && googleObj.accounts.id) {
          googleObj.accounts.id.disableAutoSelect();
        }
      } catch (error) {
        console.log('Google logout error:', error);
      }

      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Logout failed: ${errorText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Clear all cached data
      queryClient.clear();
      // Force refresh the auth state
      refetch();
      // Redirect to home page
      window.location.href = '/';
    },
    onError: (error) => {
      console.error('Logout error:', error);
      // Even if logout fails on server, clear local cache
      queryClient.clear();
      window.location.href = '/';
    }
  });

  const logout = async () => {
    return logoutMutation.mutateAsync();
  };

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    error,
    logout,
    isLoggingOut: logoutMutation.isPending
  };
}