import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface ProductData {
  id: number;
  title: string;
  storeName: string;
  description: string;
  imageUrl: string;
  originalPrice: number;
  discountPrice: number;
  category: string;
  latitude: number;
  longitude: number;
  likes: number;
  dislikes: number;
  comments: number;
  userId: number;
  createdAt: Date;
}

export async function saveProductsToFirebase(products: ProductData[]) {
  if (!db) {
    throw new Error('Firebase가 초기화되지 않았습니다');
  }

  const results = [];
  const dealsCollection = collection(db, 'Deals');

  console.log(`[Firebase] ${products.length}개 상품을 Firebase에 저장 시작`);

  for (const product of products) {
    try {
      // Firebase 문서 형식으로 변환
      const firebaseData = {
        Title: product.title,
        Store: product.storeName,
        description: product.description,
        imageUrl: product.imageUrl,
        originalPrice: product.originalPrice,
        discountedPrice: product.discountPrice,
        Category: product.category,
        latitude: product.latitude,
        longitude: product.longitude,
        likes: product.likes,
        dislikes: product.dislikes,
        comments: product.comments,
        clips: 0, // 기본값
        userId: product.userId,
        productUrl: null, // 기본값
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
        sourceApp: 'CLIPIT', // 앱에서 저장된 데이터임을 표시
        originalId: product.id // 원본 ID 보존
      };

      const docRef = await addDoc(dealsCollection, firebaseData);
      
      results.push({
        success: true,
        originalId: product.id,
        firebaseId: docRef.id,
        title: product.title
      });

      console.log(`[Firebase] 상품 저장 성공: ${product.title} (${docRef.id})`);
      
    } catch (error: any) {
      console.error(`[Firebase] 상품 저장 실패: ${product.title}`, error);
      
      results.push({
        success: false,
        originalId: product.id,
        title: product.title,
        error: error.message
      });
    }
  }

  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;

  console.log(`[Firebase] 저장 완료: 성공 ${successCount}개, 실패 ${failCount}개`);

  return {
    total: products.length,
    success: successCount,
    failed: failCount,
    results
  };
}

export async function getAllProductsFromAPI(): Promise<ProductData[]> {
  try {
    // 새로운 통합 엔드포인트 사용
    const response = await fetch('/api/admin/all-products');
    
    if (!response.ok) {
      throw new Error(`API 응답 오류: ${response.status}`);
    }
    
    const data = await response.json();
    const products = data.products || [];

    console.log(`[API] 총 ${products.length}개의 상품 발견`);
    
    return products;
    
  } catch (error) {
    console.error('[API] 상품 데이터 가져오기 실패:', error);
    throw error;
  }
}