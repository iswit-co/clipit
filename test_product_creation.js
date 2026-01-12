// Test script to create a sample product in Firestore
import { FirestoreStorage } from './server/firestore-storage.js';

async function testProductCreation() {
  try {
    console.log('Testing product creation in Firestore...');
    
    const firestoreStorage = new FirestoreStorage();
    
    const testProduct = {
      title: "테스트 할인 상품",
      storeName: "테스트 매장",
      description: "이것은 테스트용 할인 상품입니다",
      originalPrice: 10000,
      discountPrice: 7000,
      category: "식품",
      websiteUrl: "https://example.com",
      latitude: 37.5665,
      longitude: 126.9780,
      userId: 3,
      imageUrl: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=500"
    };
    
    const newProduct = await firestoreStorage.createDiscount(testProduct);
    console.log('Successfully created test product:', newProduct);
    
  } catch (error) {
    console.error('Error creating test product:', error);
  }
}

testProductCreation();