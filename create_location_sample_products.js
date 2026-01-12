import admin from 'firebase-admin';

// Firebase Admin 초기화
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = admin.firestore();

// 서울 지역 실제 매장 위치 샘플 데이터
const locationSampleProducts = [
  {
    id: '1750234570001',
    title: '강남역 CGV 영화 할인권 50% 특가',
    description: '강남역 CGV에서 사용 가능한 영화 할인권을 특가로 판매합니다. 2D/3D 영화 모두 사용 가능.',
    originalPrice: 15000,
    discountPrice: 7500,
    discountPercentage: 50,
    category: '문화/도서',
    storeName: 'CGV 강남역점',
    imageUrl: 'https://images.unsplash.com/photo-1489599063717-e3b52edab1c2?w=400&h=300&fit=crop',
    latitude: 37.4979,
    longitude: 127.0276,
    address: '서울특별시 강남구 강남대로 438',
    userId: 1,
    membershipType: 'PREMIUM',
    likes: 15,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T10:00:00'),
    expiresAt: new Date('2025-01-25T23:59:59'),
    phoneNumber: '02-1544-1122',
    businessHours: '09:30 - 24:00',
    websiteUrl: 'https://www.cgv.co.kr'
  },
  {
    id: '1750234570002',
    title: '홍대 스타벅스 아메리카노 30% 할인',
    description: '홍대입구역 근처 스타벅스에서 아메리카노 30% 할인 혜택을 제공합니다.',
    originalPrice: 4500,
    discountPrice: 3150,
    discountPercentage: 30,
    category: '식료/건강',
    storeName: '스타벅스 홍대입구역점',
    imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&h=300&fit=crop',
    latitude: 37.5573,
    longitude: 126.9245,
    address: '서울특별시 마포구 양화로 188',
    userId: 2,
    membershipType: 'PREMIUM',
    likes: 8,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T11:00:00'),
    expiresAt: new Date('2025-01-20T23:59:59'),
    phoneNumber: '02-333-2424',
    businessHours: '06:30 - 22:30'
  },
  {
    id: '1750234570003',
    title: '명동 롯데백화점 화장품 20% 할인',
    description: '명동 롯데백화점 화장품 매장에서 전 품목 20% 할인 행사를 진행합니다.',
    originalPrice: 50000,
    discountPrice: 40000,
    discountPercentage: 20,
    category: '패션/미용',
    storeName: '롯데백화점 본점',
    imageUrl: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=300&fit=crop',
    latitude: 37.5651,
    longitude: 126.9815,
    address: '서울특별시 중구 남대문로 81',
    userId: 3,
    membershipType: 'PREMIUM',
    likes: 25,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T09:30:00'),
    expiresAt: new Date('2025-01-22T23:59:59'),
    phoneNumber: '02-771-2500',
    businessHours: '10:30 - 20:00'
  },
  {
    id: '1750234570004',
    title: '이태원 맛집 삼겹살 세트 40% 할인',
    description: '이태원 유명 한식당에서 삼겹살 세트 메뉴를 40% 할인된 가격에 제공합니다.',
    originalPrice: 25000,
    discountPrice: 15000,
    discountPercentage: 40,
    category: '식료/건강',
    storeName: '이태원 한옥마을 식당',
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=400&h=300&fit=crop',
    latitude: 37.5344,
    longitude: 126.9956,
    address: '서울특별시 용산구 이태원로 177',
    userId: 4,
    membershipType: 'PREMIUM',
    likes: 18,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T12:00:00'),
    expiresAt: new Date('2025-01-19T23:59:59'),
    phoneNumber: '02-790-7788',
    businessHours: '11:00 - 22:00'
  },
  {
    id: '1750234570005',
    title: '건대 교보문고 도서 25% 할인',
    description: '건국대학교 근처 교보문고에서 모든 도서 25% 할인 행사를 진행합니다.',
    originalPrice: 20000,
    discountPrice: 15000,
    discountPercentage: 25,
    category: '문화/도서',
    storeName: '교보문고 건대점',
    imageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop',
    latitude: 37.5411,
    longitude: 127.0695,
    address: '서울특별시 광진구 능동로 120',
    userId: 5,
    membershipType: 'PREMIUM',
    likes: 12,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T13:30:00'),
    expiresAt: new Date('2025-01-21T23:59:59'),
    phoneNumber: '02-2204-8000',
    businessHours: '09:30 - 22:00'
  },
  {
    id: '1750234570006',
    title: '신촌 PC방 3시간 이용권 50% 할인',
    description: '신촌 최고 사양 PC방에서 3시간 이용권을 반값에 제공합니다.',
    originalPrice: 6000,
    discountPrice: 3000,
    discountPercentage: 50,
    category: '컴퓨터/게임',
    storeName: '신촌 게임존 PC방',
    imageUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop',
    latitude: 37.5536,
    longitude: 126.9350,
    address: '서울특별시 서대문구 신촌로 134',
    userId: 6,
    membershipType: 'PREMIUM',
    likes: 9,
    isDiscountEnded: false,
    createdAt: new Date('2025-01-18T14:00:00'),
    expiresAt: new Date('2025-01-20T23:59:59'),
    phoneNumber: '02-312-5566',
    businessHours: '24시간 운영'
  }
];

async function createLocationSampleProducts() {
  try {
    console.log('Firebase에 위치 기반 샘플 상품 데이터 생성 시작...');
    
    const batch = db.batch();
    
    for (const product of locationSampleProducts) {
      const docRef = db.collection('Deals').doc(product.id);
      batch.set(docRef, product);
    }
    
    await batch.commit();
    
    console.log(`✅ ${locationSampleProducts.length}개의 위치 기반 샘플 상품이 성공적으로 생성되었습니다.`);
    
    // 생성된 데이터 확인
    console.log('\n생성된 상품 목록:');
    locationSampleProducts.forEach((product, index) => {
      console.log(`${index + 1}. ${product.title} - ${product.storeName} (${product.address})`);
    });
    
  } catch (error) {
    console.error('❌ 위치 기반 샘플 상품 생성 중 오류 발생:', error);
  }
}

// 스크립트 실행
createLocationSampleProducts()
  .then(() => {
    console.log('\n🎉 위치 기반 샘플 데이터 생성 완료!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ 스크립트 실행 오류:', error);
    process.exit(1);
  });

export { createLocationSampleProducts };