import { collection, addDoc, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function testFirebaseWrite() {
  try {
    console.log('[Firebase Test] Deals 컬렉션 쓰기 테스트 시작...');
    
    // Test writing to Deals collection
    const testData = {
      title: 'Firebase 연결 테스트',
      description: '자동 생성된 테스트 데이터',
      price: 1000,
      createdAt: new Date(),
      testFlag: true
    };
    
    const docRef = await addDoc(collection(db, 'Deals'), testData);
    console.log('[Firebase Test] Deals 문서 생성 성공:', docRef.id);
    
    // Try to read it back
    const snapshot = await getDocs(collection(db, 'Deals'));
    console.log('[Firebase Test] Deals 읽기 결과:', {
      size: snapshot.size,
      docs: snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }))
    });
    
    return { success: true, docId: docRef.id };
  } catch (error: any) {
    console.error('[Firebase Test] Deals 오류:', {
      code: error.code,
      message: error.message,
      details: error
    });
    return { success: false, error: error.code };
  }
}

export async function testFirebaseRules() {
  try {
    console.log('[Firebase Test] Deals 컬렉션 데이터 확인...');
    
    // Focus only on Deals collection (capital D)
    try {
      const dealsRef = collection(db, 'Deals');
      const dealsSnapshot = await getDocs(dealsRef);
      
      console.log('[Firebase] Deals 컬렉션 상태:', {
        path: dealsRef.path,
        size: dealsSnapshot.size,
        empty: dealsSnapshot.empty,
        metadata: dealsSnapshot.metadata
      });

      if (dealsSnapshot.size > 0) {
        console.log('[Firebase] Deals 데이터:');
        dealsSnapshot.docs.forEach((doc, index) => {
          console.log(`[Firebase] Deal ${index + 1}:`, {
            id: doc.id,
            data: doc.data()
          });
        });
      } else {
        console.log('[Firebase] Deals 컬렉션이 비어있습니다');
      }
    } catch (error: any) {
      console.error('[Firebase] Deals 접근 오류:', {
        code: error.code,
        message: error.message
      });
    }
  } catch (error: any) {
    console.error('[Firebase Test] 전체 오류:', error);
  }
}