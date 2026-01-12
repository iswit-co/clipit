import { useEffect, useState, useCallback } from 'react';
import { collection, query, orderBy, limit, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useQueryClient } from '@tanstack/react-query';

interface FirestoreRealtimeConfig {
  enabled: boolean;
  collections: string[];
}

export function useFirestoreRealtime(config: FirestoreRealtimeConfig) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!config.enabled) return;

    const unsubscribers: (() => void)[] = [];
    
    console.log('[Firestore] 실시간 리스너 시작');
    setIsConnected(true);
    setError(null);

    try {
      // Set up real-time listeners for each collection
      config.collections.forEach(collectionName => {
        const q = query(
          collection(db, collectionName),
          orderBy('createdAt', 'desc'),
          limit(50)
        );

        const unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            console.log(`[Firestore] ${collectionName} 업데이트됨:`, snapshot.size, '개 문서');
            
            // Only invalidate queries if we have actual data
            if (snapshot.size > 0) {
              if (collectionName === 'discounts') {
                queryClient.invalidateQueries({ queryKey: ['/api/discounts/hot'] });
                queryClient.invalidateQueries({ queryKey: ['/api/discounts/premium'] });
                queryClient.invalidateQueries({ queryKey: ['/api/discounts/community'] });
              } else if (collectionName === 'stores') {
                queryClient.invalidateQueries({ queryKey: ['/api/stores/new'] });
              }
            }
            
            setLastUpdate(new Date());
            setIsConnected(true);
            setError(null);
          },
          (error) => {
            console.warn(`[Firestore] ${collectionName} 리스너 오류 (폴링으로 대체):`, error.code);
            // Don't set error for permission issues - just fall back to polling
            if (error.code === 'permission-denied') {
              setError('권한 없음 - 폴링 사용');
              setIsConnected(false);
            } else {
              setError(`연결 오류: ${error.message}`);
              setIsConnected(false);
            }
          }
        );

        unsubscribers.push(unsubscribe);
      });

      // Test connection with actual data read from multiple collections
      const testRead = async () => {
        try {
          console.log('[Firestore] 프로젝트 연결:', db.app.options.projectId);
          console.log('[Firestore] Firebase 앱 상태:', {
            name: db.app.name,
            options: db.app.options
          });
          
          // Focus on Deals collection only
          if (config.collections.includes('Deals')) {
            try {
              const dealsCollection = collection(db, 'Deals');
              console.log('[Firestore] Deals 컬렉션 테스트:', dealsCollection.path);
              
              const snapshot = await getDocs(query(dealsCollection, limit(10)));
              console.log('[Firestore] Deals 결과:', {
                exists: snapshot.size > 0,
                size: snapshot.size,
                collectionPath: dealsCollection.path,
                metadata: snapshot.metadata
              });
              
              if (snapshot.size > 0) {
                console.log('[Firestore] 발견된 Deals 데이터:');
                snapshot.docs.forEach((doc, index) => {
                  console.log(`[Firestore] Deal ${index + 1}:`, {
                    id: doc.id,
                    data: doc.data(),
                    exists: doc.exists()
                  });
                });
              } else {
                console.log('[Firestore] Deals 컬렉션이 비어있습니다');
              }
            } catch (collectionError: any) {
              console.error('[Firestore] Deals 컬렉션 오류:', {
                code: collectionError.code,
                message: collectionError.message
              });
            }
          }
          
          setIsConnected(true);
        } catch (error: any) {
          console.error('[Firestore] 데이터 읽기 실패:', error.code, error.message);
          setError(`데이터 접근 오류: ${error.code}`);
          setIsConnected(false);
        }
      };
      
      testRead();
      
    } catch (error: any) {
      console.error('[Firestore] 초기화 실패:', error);
      setError(`초기화 실패: ${error.message}`);
      setIsConnected(false);
    }

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
      setIsConnected(false);
    };
  }, [config.enabled, config.collections, queryClient]);

  const refreshData = () => {
    // Manual refresh - invalidate all related queries
    config.collections.forEach(collectionName => {
      if (collectionName === 'discounts') {
        queryClient.invalidateQueries({ queryKey: ['/api/discounts/hot'] });
        queryClient.invalidateQueries({ queryKey: ['/api/discounts/premium'] });
        queryClient.invalidateQueries({ queryKey: ['/api/discounts/community'] });
      } else if (collectionName === 'stores') {
        queryClient.invalidateQueries({ queryKey: ['/api/stores/new'] });
      }
    });
    setLastUpdate(new Date());
  };

  return {
    isConnected,
    lastUpdate,
    error,
    refreshData
  };
}