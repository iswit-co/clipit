import admin from 'firebase-admin';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  try {
    const serviceAccount = await import('./client_secret_57675115241-iavj67fokppaua3ls1flmq6p2qb6sgf0.apps.googleusercontent.com_1750213952558.json', { assert: { type: 'json' } }).then(module => module.default);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: 'clipit-be3f3'
    });
  } catch (error) {
    console.error('Firebase initialization error:', error);
    process.exit(1);
  }
}

const db = admin.firestore();

// Seoul district mappings based on latitude/longitude ranges
const getSeoulDistrictFromCoords = (lat, lng) => {
  // Seoul coordinates range approximately: 37.4-37.7, 126.8-127.2
  if (lat < 37.4 || lat > 37.7 || lng < 126.8 || lng > 127.2) {
    return null; // Not in Seoul
  }

  // Simple district mapping based on coordinate ranges
  if (lat >= 37.57 && lng >= 127.05) return '강남구';
  if (lat >= 37.57 && lng <= 126.95) return '마포구';
  if (lat >= 37.57 && lng > 126.95 && lng < 127.05) return '종로구';
  if (lat < 37.57 && lat >= 37.52 && lng >= 127.05) return '송파구';
  if (lat < 37.57 && lat >= 37.52 && lng < 127.05 && lng >= 126.95) return '영등포구';
  if (lat < 37.57 && lat >= 37.52 && lng < 126.95) return '구로구';
  if (lat < 37.52 && lng >= 127.05) return '강서구';
  if (lat < 37.52 && lng < 127.05 && lng >= 126.95) return '관악구';
  if (lat < 37.52 && lng < 126.95) return '양천구';
  
  // Default for Seoul area
  return '중구';
};

async function addRegionCityToProducts() {
  try {
    console.log('🔄 Firebase 제품 데이터에 지역 정보 추가 시작...');
    
    const dealsSnapshot = await db.collection('Deals').get();
    console.log(`📊 총 ${dealsSnapshot.size}개 제품 발견`);
    
    let updatedCount = 0;
    let skippedCount = 0;
    
    const batch = db.batch();
    
    for (const doc of dealsSnapshot.docs) {
      const data = doc.data();
      const docRef = db.collection('Deals').doc(doc.id);
      
      // Check if latitude and longitude exist
      if (data.latitude && data.longitude && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const district = getSeoulDistrictFromCoords(data.latitude, data.longitude);
        
        if (district) {
          // Add region and city fields
          batch.update(docRef, {
            region: '서울특별시',
            city: district
          });
          
          console.log(`✅ ${data.title || data.Title || doc.id}: ${district} 추가`);
          updatedCount++;
        } else {
          console.log(`⚠️ ${data.title || data.Title || doc.id}: 서울 외 지역 (좌표: ${data.latitude}, ${data.longitude})`);
          skippedCount++;
        }
      } else {
        console.log(`⏭️ ${data.title || data.Title || doc.id}: 좌표 정보 없음`);
        skippedCount++;
      }
    }
    
    if (updatedCount > 0) {
      await batch.commit();
      console.log(`🎉 완료! ${updatedCount}개 제품 업데이트, ${skippedCount}개 제품 건너뜀`);
    } else {
      console.log('📝 업데이트할 제품이 없습니다.');
    }
    
  } catch (error) {
    console.error('❌ 지역 정보 추가 중 오류:', error);
  }
}

// Execute the function
addRegionCityToProducts()
  .then(() => {
    console.log('✨ 지역 정보 추가 작업 완료');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 실행 중 오류:', error);
    process.exit(1);
  });