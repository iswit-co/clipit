import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "clipit-be3f3"
};

initializeApp(firebaseConfig);
const db = getFirestore();

async function checkAllCategories() {
  try {
    console.log('Firebase 컬렉션의 모든 카테고리 확인 중...');
    
    const dealsSnapshot = await getDocs(collection(db, 'Deals'));
    const categories = new Set();
    
    dealsSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.category) {
        categories.add(data.category);
      }
    });
    
    console.log('실제 사용되는 카테고리 목록:');
    Array.from(categories).sort().forEach(category => {
      console.log(`- ${category}`);
    });
    
    console.log(`\n총 ${categories.size}개 카테고리 발견`);
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkAllCategories();