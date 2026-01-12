const { initializeApp } = require('firebase/app');
const { getFirestore, doc, updateDoc, getDoc } = require('firebase/firestore');

// Firebase 설정
const firebaseConfig = {
  apiKey: "AIzaSyDOgzD5qK7p7bKX_YvHjmX5z9hK8X9pQ7Y",
  authDomain: "clipit-discount-app.firebaseapp.com",
  projectId: "clipit-discount-app",
  storageBucket: "clipit-discount-app.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function upgradeToPremium() {
  try {
    // 특정 사용자들을 프리미엄으로 업그레이드
    const usersToUpgrade = [1750241206932, 1750413280148]; // 테스트광고입니다 작성자들
    
    for (const userId of usersToUpgrade) {
      const userRef = doc(db, 'Users', userId.toString());
      
      // 사용자 존재 확인
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        // 프리미엄으로 업그레이드
        await updateDoc(userRef, {
          membershipType: 'PREMIUM',
          membershipExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30일 후
          updatedAt: new Date()
        });
        console.log(`✓ User ${userId} upgraded to PREMIUM`);
      } else {
        console.log(`⚠ User ${userId} not found, creating...`);
        // 사용자 생성
        await setDoc(userRef, {
          id: userId,
          username: `premium_user_${userId}`,
          email: `user${userId}@example.com`,
          password: 'hashedpassword',
          profileImage: null,
          membershipType: 'PREMIUM',
          membershipExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          membershipStatus: 'active',
          weeklyAdsUsed: 0,
          weeklyAdsResetDate: new Date(),
          totalUploads: 0,
          points: 0,
          bio: null,
          googleId: null,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`✓ User ${userId} created as PREMIUM`);
      }
    }
    
    console.log('\n프리미엄 사용자 업그레이드 완료!');
    console.log('이제 각 카테고리에서 프리미엄 특가존과 커뮤니티 분류가 올바르게 작동해야 합니다.');
    
  } catch (error) {
    console.error('업그레이드 실패:', error);
  }
}

upgradeToPremium();