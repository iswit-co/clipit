import { useState, useCallback } from 'react';
import { collection, query, limit, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useQueryClient } from '@tanstack/react-query';

interface FirebaseDataConfig {
  enabled: boolean;
  collections: string[];
}

interface FirebaseDataReturn {
  isConnected: boolean;
  error: string | null;
  refreshFirestore: () => Promise<void>;
  loadInitialData: () => Promise<void>;
}

export function useFirebaseData(config: FirebaseDataConfig): FirebaseDataReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Load data from Firestore
  const loadFirestoreData = useCallback(async (isRefresh = false) => {
    if (!config.enabled || !db) {
      return;
    }

    try {
      console.log(`[Firestore] ${isRefresh ? '수동 새로고침' : '초기 데이터 로드'} 시작`);
      
      // Focus on Deals collection only
      if (config.collections.includes('Deals')) {
        try {
          const dealsCollection = collection(db, 'Deals');
          const snapshot = await getDocs(query(dealsCollection, limit(20)));
          
          console.log(`[Firestore] Deals ${isRefresh ? '새로고침' : '로드'} 결과:`, {
            size: snapshot.size,
            collectionPath: dealsCollection.path
          });
          
          if (snapshot.size > 0) {
            console.log(`[Firestore] ${isRefresh ? '새로고침된' : '로드된'} Deals 데이터:`, 
              snapshot.docs.map(doc => ({ 
                id: doc.id, 
                title: doc.data().title || doc.data().Title 
              }))
            );
          } else {
            console.log('[Firestore] Deals 컬렉션이 비어있습니다');
          }
          
          // Invalidate related queries to trigger re-fetch
          queryClient.invalidateQueries({ queryKey: ['/api/discounts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/deals'] });
          
          setIsConnected(true);
          setError(null);
          
        } catch (collectionError: any) {
          console.error(`[Firestore] Deals ${isRefresh ? '새로고침' : '로드'} 오류:`, {
            code: collectionError.code,
            message: collectionError.message
          });
          setError(`Deals 컬렉션 오류: ${collectionError.code}`);
          setIsConnected(false);
        }
      }
    } catch (error: any) {
      console.error(`[Firestore] ${isRefresh ? '새로고침' : '로드'} 실패:`, error);
      setError(`Firebase 오류: ${error.message}`);
      setIsConnected(false);
    }
  }, [config.enabled, config.collections, queryClient]);

  // Initial data load
  const loadInitialData = useCallback(async () => {
    await loadFirestoreData(false);
  }, [loadFirestoreData]);

  // Manual refresh function
  const refreshFirestore = useCallback(async () => {
    await loadFirestoreData(true);
  }, [loadFirestoreData]);

  return {
    isConnected,
    error,
    refreshFirestore,
    loadInitialData
  };
}