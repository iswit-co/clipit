import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface RealtimeConfig {
  enabled: boolean;
  endpoints: string[];
}

export function useRealtimeData(config: RealtimeConfig) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (!config.enabled) return;

    console.log('[Realtime] 실시간 데이터 동기화 시작');
    setIsConnected(true);

    // 30초마다 데이터 자동 새로고침 (실시간 시뮬레이션)
    const interval = setInterval(() => {
      config.endpoints.forEach(endpoint => {
        queryClient.invalidateQueries({ queryKey: [endpoint] });
      });
      setLastUpdate(new Date());
    }, 30000);

    // 페이지 포커스 시 즉시 새로고침
    const handleFocus = () => {
      config.endpoints.forEach(endpoint => {
        queryClient.invalidateQueries({ queryKey: [endpoint] });
      });
      setLastUpdate(new Date());
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      setIsConnected(false);
    };
  }, [config.enabled, config.endpoints, queryClient]);

  return {
    isConnected,
    lastUpdate,
    refreshData: () => {
      config.endpoints.forEach(endpoint => {
        queryClient.invalidateQueries({ queryKey: [endpoint] });
      });
      setLastUpdate(new Date());
    }
  };
}