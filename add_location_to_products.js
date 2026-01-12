const admin = require('firebase-admin');

// Firebase 설정
const serviceAccount = {
  type: "service_account",
  project_id: process.env.FIREBASE_PROJECT_ID,
  private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: process.env.FIREBASE_CLIENT_ID,
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// 서울 지역의 다양한 위치 좌표
const seoulLocations = [
  { name: "강남역", lat: 37.4979, lng: 127.0276 },
  { name: "홍대", lat: 37.5563, lng: 126.9234 },
  { name: "명동", lat: 37.5636, lng: 126.9822 },
  { name: "이태원", lat: 37.5347, lng: 126.9941 },
  { name: "건대", lat: 37.5403, lng: 127.0699 },
  { name: "신촌", lat: 37.5596, lng: 126.9382 },
  { name: "잠실", lat: 37.5133, lng: 127.1028 },
  { name: "신림", lat: 37.4842, lng: 126.9292 },
  { name: "노원", lat: 37.6544, lng: 127.0565 },
  { name: "방배", lat: 37.4816, lng: 126.9976 }
];

async function addLocationToProducts() {
  try {
    console.log('상품에 위치 정보 추가 시작...');
    
    const snapshot = await db.collection('Deals').get();
    console.log(`총 ${snapshot.size}개 상품 발견`);
    
    const batch = db.batch();
    let updateCount = 0;
    
    snapshot.forEach((doc, index) => {
      const location = seoulLocations[index % seoulLocations.length];
      
      // 각 상품에 랜덤한 서울 지역 위치 할당
      const randomLocation = seoulLocations[Math.floor(Math.random() * seoulLocations.length)];
      
      batch.update(doc.ref, {
        latitude: randomLocation.lat,
        longitude: randomLocation.lng,
        address: `서울특별시 ${randomLocation.name}`,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      updateCount++;
      console.log(`${doc.id}: ${randomLocation.name} (${randomLocation.lat}, ${randomLocation.lng}) 할당`);
    });
    
    await batch.commit();
    console.log(`성공적으로 ${updateCount}개 상품에 위치 정보 추가 완료`);
    
  } catch (error) {
    console.error('위치 정보 추가 실패:', error);
  }
}

addLocationToProducts();