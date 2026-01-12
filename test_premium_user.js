import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC_YpKsrOO3Z7kWs05nMxOjX7qgb6BJQFY",
  authDomain: "clipit-be3f3.firebaseapp.com",
  projectId: "clipit-be3f3",
  storageBucket: "clipit-be3f3.firebasestorage.app",
  messagingSenderId: "57675115241",
  appId: "1:57675115241:web:56da6f9b0a16f6c6e1fbc0"
};

async function updateUserToPremium() {
  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    
    // 프리미엄 회원으로 업데이트
    const userRef = doc(db, 'Users', '1750406119781');
    await updateDoc(userRef, {
      membershipType: 'PREMIUM',
      membershipExpiry: new Date('2025-12-31'),
      membershipStatus: 'active'
    });
    
    console.log('사용자가 프리미엄 회원으로 업데이트되었습니다.');
  } catch (error) {
    console.error('프리미엄 회원 업데이트 실패:', error);
  }
}

updateUserToPremium();