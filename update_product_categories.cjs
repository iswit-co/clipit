// Script to update existing products with correct category names using Firebase Admin SDK
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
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

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

const categoryMapping = {
  '식품': '식료/건강',
  '의류': '패션/미용', 
  '전자제품': '가전/가구',
  '생활용품': '가전/가구',
  '스포츠': '여행/스포츠'
};

async function updateProductCategories() {
  console.log('Updating product categories to match app categories...');
  
  try {
    const dealsCollection = db.collection('Deals');
    const snapshot = await dealsCollection.get();
    
    console.log(`Found ${snapshot.size} products to check`);
    
    const batch = db.batch();
    let updateCount = 0;
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      const oldCategory = data.category;
      const newCategory = categoryMapping[oldCategory];
      
      if (newCategory && newCategory !== oldCategory) {
        console.log(`✓ Will update: ${data.title} - ${oldCategory} → ${newCategory}`);
        batch.update(doc.ref, { category: newCategory });
        updateCount++;
      } else if (oldCategory && !newCategory) {
        console.log(`? No mapping found for category: ${oldCategory} (${data.title})`);
      }
    });
    
    if (updateCount > 0) {
      await batch.commit();
      console.log(`\n✓ Successfully updated ${updateCount} products with correct categories!`);
    } else {
      console.log('\nNo products needed category updates.');
    }
    
  } catch (error) {
    console.error('Error updating categories:', error);
  }
}

// Run the script
updateProductCategories().catch(console.error);