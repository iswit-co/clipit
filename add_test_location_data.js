import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';

// Firebase 초기화
const serviceAccountKey = JSON.parse(readFileSync('./attached_assets/client_secret_57675115241-iavj67fokppaua3ls1flmq6p2qb6sgf0.apps.googleusercontent.com_1750213952558.json', 'utf8'));

const app = initializeApp({
  credential: cert(serviceAccountKey),
  databaseURL: 'https://clipit-b7c47-default-rtdb.firebaseio.com'
});

const db = getFirestore(app);

async function addLocationToTestProducts() {
  try {
    // 몇 개 상품에 지역 정보 추가
    const updates = [
      { id: '1750070633869', region: '서울특별시', city: '강남구' },
      { id: '1750154310283', region: '서울특별시', city: '서초구' },
      { id: '1750154311383', region: '부산광역시', city: '해운대구' },
      { id: '1750497642452', region: '서울특별시', city: '강남구' }
    ];

    for (const update of updates) {
      await db.collection('Deals').doc(update.id).update({
        region: update.region,
        city: update.city
      });
      console.log(`✓ Updated product ${update.id} with region: ${update.region}, city: ${update.city}`);
    }

    console.log('\n✓ Location data added successfully to test products');
    console.log('Now you can test region filtering:');
    console.log('- 서울특별시 강남구: 2 products');
    console.log('- 서울특별시 서초구: 1 product');
    console.log('- 부산광역시 해운대구: 1 product');
    
  } catch (error) {
    console.error('Error adding location data:', error);
  }
}

addLocationToTestProducts();