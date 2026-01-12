// 이미지 URL 확인 스크립트
import admin from 'firebase-admin';

// Firebase Admin 초기화
const serviceAccount = {
  type: process.env.FIREBASE_TYPE || "service_account",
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

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkImageUrls() {
  try {
    console.log('이미지 URL 확인 시작...');
    
    const snapshot = await db.collection('Deals').limit(10).get();
    
    console.log(`총 ${snapshot.size}개 상품 확인`);
    
    snapshot.docs.forEach((doc, index) => {
      const data = doc.data();
      console.log(`\n상품 ${index + 1}:`);
      console.log('ID:', doc.id);
      console.log('제목:', data.title || data.Title);
      console.log('이미지 URL:', data.imageUrl || data.image || data.Image);
      console.log('이미지 필드들:', {
        imageUrl: data.imageUrl,
        image: data.image,
        Image: data.Image
      });
      
      // 이미지 URL이 유효한지 간단히 체크
      const imgUrl = data.imageUrl || data.image || data.Image;
      if (!imgUrl) {
        console.log('⚠️ 이미지 URL이 없습니다!');
      } else if (!imgUrl.startsWith('http')) {
        console.log('⚠️ 유효하지 않은 이미지 URL:', imgUrl);
      } else {
        console.log('✅ 이미지 URL 정상');
      }
    });
    
  } catch (error) {
    console.error('이미지 URL 확인 중 오류:', error);
  }
}

checkImageUrls();