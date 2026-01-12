import admin from 'firebase-admin';

// Firebase Admin 초기화
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    }),
  });
}

const db = admin.firestore();

async function createSampleStores() {
  console.log('샘플 상점 데이터를 생성합니다...');

  const stores = [
    {
      id: Date.now() + 1,
      name: "프리미엄 마트",
      description: "신선한 식재료와 생활용품을 한번에! 매일 특가 상품이 준비되어 있습니다.",
      imageUrl: "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400&h=300&fit=crop",
      latitude: 37.5665,
      longitude: 126.9780,
      address: "서울시 중구 명동길 123",
      openingEvent: "그랜드 오픈 기념 전품목 20% 할인!",
      isNew: true,
      createdAt: new Date(),
    },
    {
      id: Date.now() + 2,
      name: "스타일리시 카페",
      description: "분위기 좋은 카페에서 프리미엄 원두로 내린 커피를 즐겨보세요.",
      imageUrl: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=400&h=300&fit=crop",
      latitude: 37.5560,
      longitude: 126.9723,
      address: "서울시 중구 을지로 456",
      openingEvent: "신규 오픈! 아메리카노 1+1 이벤트",
      isNew: true,
      createdAt: new Date(),
    },
    {
      id: Date.now() + 3,
      name: "테크 스토어",
      description: "최신 전자제품과 액세서리를 만나보세요. 정품 보장과 A/S 서비스 제공!",
      imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=300&fit=crop",
      latitude: 37.5450,
      longitude: 126.9567,
      address: "서울시 중구 회현동 789",
      openingEvent: "신규 매장 오픈 기념 스마트폰 케이스 무료증정",
      isNew: true,
      createdAt: new Date(),
    },
    {
      id: Date.now() + 4,
      name: "베이커리 하우스",
      description: "매일 새벽에 구워내는 신선한 빵과 디저트. 수제 케이크 주문 제작 가능!",
      imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop",
      latitude: 37.5340,
      longitude: 126.9456,
      address: "서울시 중구 충무로 321",
      openingEvent: "오픈 기념 크로와상 50% 특가",
      isNew: true,
      createdAt: new Date(),
    }
  ];

  try {
    const batch = db.batch();
    
    stores.forEach((store) => {
      const docRef = db.collection('Stores').doc(store.id.toString());
      batch.set(docRef, store);
    });

    await batch.commit();
    console.log('✅ 샘플 상점 데이터가 성공적으로 생성되었습니다!');
    console.log(`총 ${stores.length}개의 상점이 추가되었습니다.`);
    
    stores.forEach(store => {
      console.log(`- ${store.name}: ${store.address}`);
    });

  } catch (error) {
    console.error('❌ 상점 생성 중 오류 발생:', error);
  }
}

// 스크립트 실행
createSampleStores().then(() => {
  console.log('스크립트 실행 완료');
  process.exit(0);
}).catch(error => {
  console.error('스크립트 실행 오류:', error);
  process.exit(1);
});