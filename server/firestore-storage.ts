import { db, collections } from './firebase-config';
import { 
  User, InsertUser, 
  Store, InsertStore,
  Discount, InsertDiscount,
  FeaturedDiscount, InsertFeaturedDiscount,
  SavedDiscount, InsertSavedDiscount,
  Notification, InsertNotification,
  Announcement, InsertAnnouncement,
  Banner, InsertBanner,
  KeywordAlert, InsertKeywordAlert,
  PremiumApplication, InsertPremiumApplication,
  Follow, InsertFollow
} from '@shared/schema';
import { IStorage } from './storage';

// Type conversion helpers for Firestore compatibility
const convertTimestamp = (timestamp: any): Date => {
  if (timestamp && timestamp.toDate) {
    return timestamp.toDate();
  }
  return timestamp instanceof Date ? timestamp : new Date(timestamp);
};

export class FirestoreStorage implements IStorage {
  public determineMembershipType(data: any): string {
    // Check for premium indicators in title, description, or price
    const title = (data.title || data.Title || '').toLowerCase();
    const description = (data.description || data.Description || '').toLowerCase();
    const originalPrice = data.originalPrice || data.OriginalPrice || 0;
    
    // Premium indicators: high-value items or premium keywords
    const premiumKeywords = ['프리미엄', 'premium', '고급', '특가', '럭셔리', 'luxury'];
    const hasPremiumKeyword = premiumKeywords.some(keyword => 
      title.includes(keyword) || description.includes(keyword)
    );
    
    // High-value items (over 100,000 won) or items with premium keywords
    if (originalPrice > 100000 || hasPremiumKeyword) {
      return 'PREMIUM';
    }
    
    return 'FREE';
  }
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const doc = await db.collection(collections.users).doc(id.toString()).get();
    return doc.exists ? { id, ...doc.data() } as User : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!email) return undefined;
    
    const snapshot = await db.collection(collections.users)
      .where('email', '==', email)
      .limit(1)
      .get();
    
    if (snapshot.empty) return undefined;
    
    const doc = snapshot.docs[0];
    return { id: parseInt(doc.id), ...doc.data() } as User;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const snapshot = await db.collection(collections.users)
      .where('username', '==', username)
      .limit(1)
      .get();
    
    if (snapshot.empty) return undefined;
    
    const doc = snapshot.docs[0];
    return { id: parseInt(doc.id), ...doc.data() } as User;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = Date.now();
    const user: User = {
      id,
      username: userData.username,
      password: userData.password,
      email: userData.email || null,
      profileImage: userData.profileImage || null,
      membershipType: userData.membershipType || "free",
      membershipStatus: "active",
      membershipExpiry: userData.membershipExpiry || null,
      weeklyAdsUsed: 0,
      weeklyAdsResetDate: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      googleId: userData.googleId || null,
      createdAt: new Date()
    };
    
    await db.collection(collections.users).doc(id.toString()).set(user);
    return user;
  }

  async getUserProfile(id: number): Promise<User | undefined> {
    return this.getUser(id);
  }

  async updateUserProfile(id: number, updates: { username?: string; bio?: string }): Promise<void> {
    await db.collection(collections.users).doc(id.toString()).update({
      ...updates,
      updatedAt: new Date()
    });
  }

  async updateUserProfileImage(id: number, imageUrl: string): Promise<void> {
    await db.collection(collections.users).doc(id.toString()).update({
      profileImage: imageUrl,
      updatedAt: new Date()
    });
  }

  // Admin user management
  async getAllUsersForAdmin(): Promise<User[]> {
    const snapshot = await db.collection(collections.users)
      .orderBy('createdAt', 'desc')
      .get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: parseInt(doc.id),
        username: data.username || '',
        email: data.email || null,
        profileImage: data.profileImage || null,
        membershipType: data.membershipType || 'FREE',
        membershipExpiry: convertTimestamp(data.membershipExpiry) || null,
        createdAt: convertTimestamp(data.createdAt) || new Date(),
        updatedAt: convertTimestamp(data.updatedAt) || new Date(),
        password: data.password || '',
        googleId: data.googleId || null,
        bio: data.bio || null
      };
    }) as User[];
  }

  async updateUserMembership(id: number, membershipType: string, membershipExpiry?: Date): Promise<void> {
    if (!db) {
      throw new Error('Firestore database not initialized');
    }

    const updateData: any = {
      membershipType,
      updatedAt: new Date()
    };
    
    if (membershipExpiry) {
      updateData.membershipExpiry = membershipExpiry;
    } else if (membershipType === 'FREE') {
      // When downgrading to FREE, remove membership expiry
      updateData.membershipExpiry = null;
    }
    
    console.log(`[Firestore] Updating user ${id} membership:`, updateData);
    
    try {
      await db.collection(collections.users).doc(id.toString()).update(updateData);
      console.log(`[Firestore] Successfully updated user ${id} membership to ${membershipType}`);
    } catch (error) {
      console.error(`[Firestore] Error updating user ${id} membership:`, error);
      throw new Error(`Failed to update user membership: ${error}`);
    }
  }

  // Store operations
  async getStore(id: number): Promise<Store | undefined> {
    const doc = await db.collection(collections.stores).doc(id.toString()).get();
    return doc.exists ? { id, ...doc.data() } as Store : undefined;
  }

  async createStore(storeData: InsertStore): Promise<Store> {
    const id = Date.now();
    const store: Store = {
      id,
      ...storeData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await db.collection(collections.stores).doc(id.toString()).set(store);
    return store;
  }

  async getNewStores(): Promise<Store[]> {
    const snapshot = await db.collection(collections.stores)
      .orderBy('createdAt', 'desc')
      .limit(6)
      .get();
    
    return snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    })) as Store[];
  }

  async getStoresByLocation(lat: number, lng: number, radius: number): Promise<(Store & { distance: number })[]> {
    // For now, get all stores and calculate distance on server
    // In production, use GeoFirestore for efficient geo queries
    const snapshot = await db.collection(collections.stores).get();
    
    const stores = snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    })) as Store[];

    return stores.map(store => ({
      ...store,
      distance: this.calculateDistance(lat, lng, store.latitude, store.longitude)
    })).filter(store => store.distance <= radius);
  }

  async getDiscountsByLocation(lat: number, lng: number, radius: number): Promise<(Discount & { distance: number })[]> {
    try {
      // 내주변 핫딜: 프리미엄회원이 올린 광고 중 주소위치 표시한 광고 중 사용자 주변 거리 가까운 순 4개
      const snapshot = await db.collection('Deals')
        .where('isDiscountEnded', '==', false)
        .get();
      
      const allDeals = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: typeof data.id === 'string' ? parseInt(data.id) : data.id || Date.now(),
          title: data.title || data.Title || '제목 없음',
          description: data.description || data.Description || '',
          originalPrice: data.originalPrice || data.OriginalPrice || 0,
          discountPrice: data.discountPrice || data.DiscountPrice || 0,
          discountPercentage: data.discountPercentage || 0,
          category: data.category || data.Category || '기타',
          storeName: data.storeName || data.StoreName || '매장명 없음',
          imageUrl: data.imageUrl || data.image || data.Image || data.imageUrls?.[0] || data.photo || data.Photo || null,
          latitude: data.latitude || 37.5665,
          longitude: data.longitude || 126.9780,
          userId: data.userId || 1,
          membershipType: data.membershipType || this.determineMembershipType(data),
          likes: data.likes || 0,
          isDiscountEnded: data.isDiscountEnded || false,
          createdAt: convertTimestamp(data.createdAt) || new Date(),
          updatedAt: convertTimestamp(data.updatedAt) || new Date(),
          expiresAt: convertTimestamp(data.expiresAt) || new Date(),
          additionalImages: data.additionalImages || [],
          saleStartDate: convertTimestamp(data.saleStartDate) || null,
          saleEndDate: convertTimestamp(data.saleEndDate) || null,
          websiteUrl: data.websiteUrl || null,
          address: data.address || null,
          phoneNumber: data.phoneNumber || null,
          businessHours: data.businessHours || null,
          discountCode: data.discountCode || null,
          maxDiscountAmount: data.maxDiscountAmount || null,
          minPurchaseAmount: data.minPurchaseAmount || null
        };
      });

      // Filter for premium members only with both location coordinates AND address
      const premiumDealsWithLocation = allDeals
        .filter(deal => {
          const membershipType = deal.membershipType || this.determineMembershipType(deal);
          const hasLocationData = deal.latitude && deal.longitude;
          const hasAddress = deal.address && deal.address.trim().length > 0;
          return membershipType === 'PREMIUM' && hasLocationData && hasAddress;
        })
        .map(deal => ({
          ...deal,
          distance: this.calculateDistance(lat, lng, deal.latitude || 37.5665, deal.longitude || 126.9780)
        }))
        .filter(deal => deal.distance <= radius)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4); // 가까운 순 4개만

      return premiumDealsWithLocation;
    } catch (error) {
      console.error('[Firestore] Error fetching deals by location:', error);
      return [];
    }
  }

  // Discount operations
  async getDiscount(id: number): Promise<Discount | undefined> {
    if (!db) return undefined;
    
    try {
      // Firestore stores IDs as both numbers and strings, so we search for both formats
      const numericSnapshot = await db.collection(collections.discounts)
        .where('id', '==', id)
        .limit(1)
        .get();
      
      const stringSnapshot = await db.collection(collections.discounts)
        .where('id', '==', id.toString())
        .limit(1)
        .get();
      
      let snapshot = numericSnapshot.size > 0 ? numericSnapshot : stringSnapshot;
      
      if (snapshot.empty) {
        return undefined;
      }
      
      const doc = snapshot.docs[0];
      const data = doc.data();
      
      // Parse additionalImages if it's a JSON string
      let additionalImages = [];
      if (data.additionalImages) {
        try {
          additionalImages = typeof data.additionalImages === 'string' 
            ? JSON.parse(data.additionalImages) 
            : data.additionalImages;
        } catch (error) {
          console.error('Error parsing additionalImages:', error);
          additionalImages = [];
        }
      }
      
      // Ensure ID is a number for consistency
      return {
        ...data,
        id: typeof data.id === 'string' ? parseInt(data.id) : data.id,
        additionalImages: additionalImages
      } as Discount;
    } catch (error) {
      console.error(`Error fetching discount ${id}:`, error);
      return undefined;
    }
  }

  async getDiscountWithUser(id: number): Promise<(Discount & { user: User }) | undefined> {
    const discount = await this.getDiscount(id);
    if (!discount) return undefined;
    
    // Try to get user, but provide fallback if user doesn't exist
    let user = await this.getUser(discount.userId);
    if (!user) {
      console.log(`User ${discount.userId} not found, creating fallback user`);
      // Create a minimal user object as fallback
      user = {
        id: discount.userId,
        username: `사용자${discount.userId}`,
        kakaoId: null,
        email: null,
        profileImage: null,
        membershipType: 'FREE',
        membershipExpiry: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }
    
    return { ...discount, user };
  }

  async createDiscount(discountData: InsertDiscount): Promise<Discount> {
    const id = Date.now();
    const discount: Discount = {
      id,
      ...discountData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Save to both collections for consistency
    await db!.collection('Deals').doc(id.toString()).set(discount);
    await db!.collection(collections.discounts).doc(id.toString()).set(discount);
    
    // Check for keyword matches and create notifications
    const matchingAlerts = await this.checkKeywordMatches(discount.title, discount.description);
    for (const alert of matchingAlerts) {
      if (alert.isActive) {
        await this.createNotification({
          userId: alert.userId,
          title: `키워드 알림: ${alert.keyword}`,
          message: `"${discount.title}" 할인 정보가 등록되었습니다.`,
          type: 'keyword_match',
          data: { discountId: discount.id, keyword: alert.keyword },
          isRead: false
        });
      }
    }
    
    return discount;
  }

  async endDiscount(discountId: number, endedBy: string): Promise<void> {
    await db.collection(collections.discounts).doc(discountId.toString()).update({
      isDiscountEnded: true,
      discountEndedBy: endedBy,
      discountEndedAt: new Date().toISOString(),
      updatedAt: new Date()
    });
  }

  async getHotDeals(): Promise<(Discount & { distance: number })[]> {
    try {
      // 오늘의 핫딜: 일반회원 + 프리미엄회원 모든 광고 중 좋아요 순위 상위 8개
      // Get all deals and filter client-side to avoid index requirements
      const snapshot = await db.collection('Deals').get();
      
      // Get all users first for user information lookup
      const usersSnapshot = await db.collection('Users').get();
      const usersMap = new Map<string, any>();
      
      usersSnapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        usersMap.set(userDoc.id, userData);
      });

      const allDeals = snapshot.docs.map(doc => {
        const data = doc.data();
        const userId = data.userId?.toString() || '1';
        const userData = usersMap.get(userId);
        
        return {
          id: typeof data.id === 'string' ? parseInt(data.id) : data.id || Date.now(),
          title: data.title || data.Title || '제목 없음',
          description: data.description || data.Description || '',
          originalPrice: data.originalPrice || data.OriginalPrice || 0,
          discountPrice: data.discountPrice || data.DiscountPrice || 0,
          discountPercentage: data.discountPercentage || 0,
          category: data.category || data.Category || '기타',
          storeName: data.storeName || data.StoreName || '매장명 없음',
          imageUrl: data.imageUrl || data.image || data.Image || data.imageUrls?.[0] || data.photo || data.Photo || null,
          latitude: data.latitude || 37.5665,
          longitude: data.longitude || 126.9780,
          userId: data.userId || 1,
          username: userData?.username || '익명사용자',
          membershipType: userData?.membershipType || this.determineMembershipType(data),
          likes: data.likes || 0,
          isDiscountEnded: data.isDiscountEnded || false,
          createdAt: convertTimestamp(data.createdAt) || new Date(),
          updatedAt: convertTimestamp(data.updatedAt) || new Date(),
          expiresAt: convertTimestamp(data.expiresAt) || new Date()
        } as Discount;
      });

      // Include all deals (active and ended), sort by likes, and limit to 8
      const hotDeals = allDeals
        .sort((a, b) => (b.likes || 0) - (a.likes || 0))
        .slice(0, 8);

      return hotDeals.map(deal => ({
        ...deal,
        distance: 2.5
      }));
    } catch (error) {
      console.error('[Firestore] Error fetching hot deals from Deals collection:', error);
      return [];
    }
  }

  async getPremiumDeals(category?: string, sortBy: string = 'latest', region?: string, city?: string): Promise<(Discount & { distance: number })[]> {
    try {
      // 프리미엄 특가존: 프리미엄회원 광고 중 좋아요 순위 상위 8개
      // Get all deals and filter client-side to avoid index requirements
      const snapshot = await db.collection('Deals').get();
      
      // Get all users first for user information lookup
      const premiumUsersSnapshot = await db.collection('Users').get();
      const premiumUsersMap = new Map<string, any>();
      
      premiumUsersSnapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        premiumUsersMap.set(userDoc.id, userData);
      });

      const allDeals = snapshot.docs.map(doc => {
        const data = doc.data();
        const userId = data.userId?.toString() || '1';
        const userData = premiumUsersMap.get(userId);
        
        return {
          id: typeof data.id === 'string' ? parseInt(data.id) : data.id || Date.now(),
          title: data.title || data.Title || '제목 없음',
          description: data.description || data.Description || '',
          originalPrice: data.originalPrice || data.OriginalPrice || 0,
          discountPrice: data.discountPrice || data.DiscountPrice || 0,
          discountPercentage: data.discountPercentage || 0,
          category: data.category || data.Category || '기타',
          storeName: data.storeName || data.StoreName || '매장명 없음',
          imageUrl: data.imageUrl || data.image || data.Image || data.imageUrls?.[0] || data.photo || data.Photo || null,
          latitude: data.latitude || 37.5665,
          longitude: data.longitude || 126.9780,
          region: data.region || null,
          city: data.city || null,
          userId: data.userId || 1,
          username: userData?.username || '익명사용자',
          membershipType: userData?.membershipType || this.determineMembershipType(data),
          likes: data.likes || 0,
          isDiscountEnded: data.isDiscountEnded || false,
          createdAt: convertTimestamp(data.createdAt) || new Date(),
          updatedAt: convertTimestamp(data.updatedAt) || new Date(),
          expiresAt: convertTimestamp(data.expiresAt) || new Date()
        };
      });

      // Map English category names to Korean for filtering
      const categoryMapping: { [key: string]: string } = {
        'electronics-furniture': '가전/가구',
        'fashion-beauty': '패션/미용', 
        'food-health': '식료/건강',
        'computer-games': '컴퓨터/게임',
        'travel-sports': '여행/스포츠',
        'kids': '유아동/키즈',
        'finance': '금융',
        'education': '교육',
        'pets-other': '반려동물/기타',
        'international': '해외직구'
      };

      // Get all users to check their actual membership types
      const premiumMembershipSnapshot = await db.collection('Users').get();
      const premiumUserIds = new Set<number>();
      
      premiumMembershipSnapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        const userId = parseInt(userDoc.id);
        if (userData.membershipType === 'PREMIUM') {
          premiumUserIds.add(userId);
        }
      });

      // Filter for premium deals: ONLY posted by actual premium users
      let premiumDeals = allDeals.filter(deal => {
        // Include all deals (active and ended) from actual premium users
        const isPremiumUser = premiumUserIds.has(deal.userId);
        
        if (isPremiumUser) {
          console.log(`Deal ${deal.id}: ${deal.title} - INCLUDED (Premium user), originalPrice: ${deal.originalPrice}, userId: ${deal.userId}`);
          return true;
        } else {
          console.log(`Deal ${deal.id}: ${deal.title} - EXCLUDED (Not premium user), originalPrice: ${deal.originalPrice}, userId: ${deal.userId}`);
          return false;
        }
      });
      
      // Apply category filter if specified
      if (category && category !== 'all' && categoryMapping[category]) {
        const koreanCategory = categoryMapping[category];
        premiumDeals = premiumDeals.filter(deal => deal.category === koreanCategory);
      }

      // Apply location filter if specified
      // Show products that match the selected region/city OR products without location data (available everywhere)
      if (region && region !== 'all') {
        const beforeFilterCount = premiumDeals.length;
        premiumDeals = premiumDeals.filter(deal => {
          const dealRegion = (deal as any).region;
          const hasRegion = dealRegion && dealRegion.trim() !== '';
          const matchesRegion = dealRegion === region;
          const includeProduct = matchesRegion || !hasRegion;
          
          if (!hasRegion) {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - INCLUDED (no region data)`);
          } else if (matchesRegion) {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - INCLUDED (region match: ${dealRegion})`);
          } else {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - EXCLUDED (region mismatch: ${dealRegion} vs ${region})`);
          }
          
          return includeProduct;
        });
        console.log(`Premium region filter ${region}: ${beforeFilterCount} -> ${premiumDeals.length} deals`);
      }
      
      if (city && city !== 'all') {
        const beforeFilterCount = premiumDeals.length;
        premiumDeals = premiumDeals.filter(deal => {
          const dealCity = (deal as any).city;
          const hasCity = dealCity && dealCity.trim() !== '';
          const matchesCity = dealCity === city;
          const includeProduct = matchesCity || !hasCity;
          
          if (!hasCity) {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - INCLUDED (no city data)`);
          } else if (matchesCity) {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - INCLUDED (city match: ${dealCity})`);
          } else {
            console.log(`Premium Deal ${(deal as any).id}: ${(deal as any).title} - EXCLUDED (city mismatch: ${dealCity} vs ${city})`);
          }
          
          return includeProduct;
        });
        console.log(`Premium city filter ${city}: ${beforeFilterCount} -> ${premiumDeals.length} deals`);
      }

      // Sort based on sortBy parameter
      if (sortBy === 'popular') {
        premiumDeals.sort((a, b) => (b.likes || 0) - (a.likes || 0));
      } else if (sortBy === 'discount') {
        premiumDeals.sort((a, b) => {
          const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
          const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
          return discountB - discountA;
        });
      } else {
        // Default: latest (newest first)
        premiumDeals.sort((a, b) => {
          const timeA = new Date(a.createdAt).getTime();
          const timeB = new Date(b.createdAt).getTime();
          return timeB - timeA;
        });
      }

      // Get top 8 and return with distance and user info
      const premiumDealsWithUsers = await Promise.all(
        premiumDeals.slice(0, 8).map(async (deal) => {
          let user = null;
          if (deal.userId) {
            try {
              const userDoc = await db!.collection('Users').doc(deal.userId.toString()).get();
              if (userDoc.exists) {
                const userData = userDoc.data();
                user = {
                  id: userData?.id || deal.userId,
                  username: userData?.username || '프리미엄 멤버',
                  profileImage: userData?.profileImage || null
                };
              }
            } catch (error) {
              console.log(`User ${deal.userId} not found, using fallback`);
            }
          }
          
          return {
            ...deal,
            distance: 2.5,
            user: user || { id: deal.userId || 0, username: '프리미엄 멤버', profileImage: null }
          };
        })
      );
      
      return premiumDealsWithUsers;
    } catch (error) {
      console.error('[Firestore] Error fetching premium deals from Deals collection:', error);
      return [];
    }
  }

  async getUserSharedDeals(category?: string, sortBy: string = 'latest', region?: string, city?: string): Promise<(Discount & { user: { id: number, username: string, profileImage?: string } })[]> {
    try {
      // 실시간 인기득템: 모든 일반 회원이 올리는 실시간 광고 100개
      // Get all deals and filter client-side to avoid index requirements
      const snapshot = await db!.collection('Deals').get();
      
      // Get all users first for user information lookup
      const communityUsersSnapshot = await db!.collection('Users').get();
      const communityUsersMap = new Map<string, any>();
      
      communityUsersSnapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        communityUsersMap.set(userDoc.id, userData);
      });

      const allDeals = snapshot.docs.map(doc => {
        const data = doc.data();
        const userId = data.userId?.toString() || '1';
        const userData = communityUsersMap.get(userId);
        
        return {
          id: typeof data.id === 'string' ? parseInt(data.id) : data.id || Date.now(),
          title: data.title || data.Title || '제목 없음',
          description: data.description || data.Description || '',
          originalPrice: data.originalPrice || data.OriginalPrice || 0,
          discountPrice: data.discountPrice || data.DiscountPrice || 0,
          discountPercentage: data.discountPercentage || 0,
          category: data.category || data.Category || '기타',
          storeName: data.storeName || data.StoreName || '매장명 없음',
          imageUrl: data.imageUrl || data.image || data.Image || data.imageUrls?.[0] || data.photo || data.Photo || null,
          latitude: data.latitude || 37.5665,
          longitude: data.longitude || 126.9780,
          region: data.region || null,
          city: data.city || null,
          userId: data.userId || 1,
          membershipType: userData?.membershipType || this.determineMembershipType(data),
          likes: data.likes || 0,
          isDiscountEnded: data.isDiscountEnded || false,
          createdAt: convertTimestamp(data.createdAt) || new Date(),
          updatedAt: convertTimestamp(data.updatedAt) || new Date(),
          expiresAt: convertTimestamp(data.expiresAt) || new Date(),
          user: {
            id: data.userId || 1,
            username: userData?.username || '익명사용자',
            profileImage: userData?.profileImage || undefined
          }
        };
      });

      // Map English category names to Korean for filtering
      const categoryMapping: { [key: string]: string } = {
        'electronics-furniture': '가전/가구',
        'fashion-beauty': '패션/미용', 
        'food-health': '식료/건강',
        'computer-games': '컴퓨터/게임',
        'travel-sports': '여행/스포츠',
        'kids': '유아동/키즈',
        'finance': '금융',
        'education': '교육',
        'pets-other': '반려동물/기타',
        'international': '해외직구'
      };

      // Filter by category if specified
      let filteredDeals = allDeals;
      if (category && category !== 'undefined') {
        const koreanCategory = categoryMapping[category] || category;
        filteredDeals = allDeals.filter(deal => deal.category === koreanCategory);
      }

      // Apply location filter if specified (inclusive filtering)
      // Show products that match the selected region/city OR products without location data (available everywhere)
      if (region && region !== 'undefined' && region !== 'all') {
        filteredDeals = filteredDeals.filter(deal => {
          const dealRegion = (deal as any).region;
          const hasRegion = dealRegion && dealRegion.trim() !== '';
          return dealRegion === region || !hasRegion;
        });
      }
      
      if (city && city !== 'undefined' && city !== 'all') {
        filteredDeals = filteredDeals.filter(deal => {
          const dealCity = (deal as any).city;
          const hasCity = dealCity && dealCity.trim() !== '';
          return dealCity === city || !hasCity;
        });
      }

      // Get all users to check their actual membership types
      const hotDealsUsersSnapshot = await db!.collection('Users').get();
      const premiumUserIds = new Set<number>();
      
      hotDealsUsersSnapshot.docs.forEach(userDoc => {
        const userData = userDoc.data();
        const userId = parseInt(userDoc.id);
        if (userData.membershipType === 'PREMIUM') {
          premiumUserIds.add(userId);
        }
      });

      // For community section, we need to exclude premium users
      // Include all deals (active and ended) and exclude actual premium user deals
      let freeUserDeals = filteredDeals.filter(deal => {
        // Exclude deals from actual premium users
        return !premiumUserIds.has(deal.userId);
      });

      // Sort based on sortBy parameter
      if (sortBy === 'popular') {
        freeUserDeals.sort((a, b) => (b.likes || 0) - (a.likes || 0));
      } else if (sortBy === 'discount') {
        freeUserDeals.sort((a, b) => {
          const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
          const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
          return discountB - discountA;
        });
      } else {
        // Default: latest (newest first)
        freeUserDeals.sort((a, b) => {
          const timeA = new Date(a.createdAt).getTime();
          const timeB = new Date(b.createdAt).getTime();
          return timeB - timeA;
        });
      }

      console.log(`User deals result: ${freeUserDeals.length}, newest: ${freeUserDeals[0]?.title || 'none'}`);
      console.log(`Top 3 newest deals: ${freeUserDeals.slice(0, 3).map(d => `${d.title} (${new Date(d.createdAt).toLocaleString()})`).join(', ')}`);
      
      // For home page (no category), limit to 100. For category pages, show all
      return category && category !== 'undefined' ? freeUserDeals : freeUserDeals.slice(0, 100);
    } catch (error) {
      console.error('[Firestore] Error fetching user shared deals from Deals collection:', error);
      return [];
    }
  }

  async getUserUploads(userId: number): Promise<Discount[]> {
    // Get all deals and filter client-side to avoid index requirements
    const snapshot = await db!.collection('Deals').get();
    
    const userDeals = snapshot.docs
      .map(doc => ({
        id: parseInt(doc.id),
        ...doc.data()
      }))
      .filter((deal: any) => deal.userId === userId)
      .sort((a: any, b: any) => {
        const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return bTime.getTime() - aTime.getTime();
      });
    
    return userDeals as Discount[];
  }

  async getDiscountsByCategory(category: string, sortBy: string = 'latest'): Promise<(Discount & { distance: number })[]> {
    try {
      // Read from Firestore Deals collection exclusively
      let query = db.collection('Deals');
      
      // Map English category names to Korean
      const categoryMapping: { [key: string]: string } = {
        'electronics-furniture': '가전/가구',
        'fashion-beauty': '패션/미용', 
        'food-health': '식료/건강',
        'computer-games': '컴퓨터/게임',
        'travel-sports': '여행/스포츠',
        'kids': '유아동/키즈',
        'finance': '금융',
        'education': '교육',
        'pets-other': '반려동물/기타',
        'international': '해외직구'
      };
      
      // Get all deals first, then filter client-side to avoid index requirements
      const snapshot = await query.get();
      
      let deals = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: parseInt(doc.id) || Date.now(),
          title: data.title || data.Title || '제목 없음',
          description: data.description || data.Description || '',
          originalPrice: data.originalPrice || data.OriginalPrice || 0,
          discountPrice: data.discountPrice || data.DiscountPrice || 0,
          discountPercentage: data.discountPercentage || 0,
          category: data.category || data.Category || '기타',
          storeName: data.storeName || data.StoreName || '매장명 없음',
          location: data.location || { lat: 37.5665, lng: 126.9780 },
          image: data.image || data.Image || '',
          userId: data.userId || 1,
          likes: data.likes || 0,
          isDiscountEnded: data.isDiscountEnded || false,
          createdAt: convertTimestamp(data.createdAt) || new Date(),
          updatedAt: convertTimestamp(data.updatedAt) || new Date()
        } as Discount;
      });

      // Filter by category client-side to avoid Firestore index requirements
      if (category !== '전체') {
        const koreanCategory = categoryMapping[category] || category;
        console.log(`[Category Filter] Looking for category: ${category} -> ${koreanCategory}`);
        console.log(`[Category Filter] Available deals:`, deals.map(d => `${d.id}: ${d.title} (category: ${d.category})`));
        deals = deals.filter(deal => deal.category === koreanCategory);
        console.log(`[Category Filter] Filtered results: ${deals.length} deals`);
      }

      // Sort based on sortBy parameter
      if (sortBy === 'popular') {
        deals.sort((a, b) => (b.likes || 0) - (a.likes || 0));
      } else if (sortBy === 'discount') {
        deals.sort((a, b) => {
          const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
          const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
          return discountB - discountA;
        });
      } else {
        // Default: latest (newest first)
        deals.sort((a, b) => {
          const timeA = new Date(a.createdAt).getTime();
          const timeB = new Date(b.createdAt).getTime();
          return timeB - timeA;
        });
      }

      return deals.map(deal => ({
        ...deal,
        distance: 2.5 // Mock distance for UI
      }));
    } catch (error) {
      console.error('[Firestore] Error fetching discounts by category from Deals collection:', error);
      return [];
    }
  }

  // Featured discount operations
  async getFeaturedDiscounts(): Promise<FeaturedDiscount[]> {
    const snapshot = await db.collection(collections.featuredDiscounts)
      .orderBy('createdAt', 'desc')
      .get();
    
    return snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    })) as FeaturedDiscount[];
  }

  async createFeaturedDiscount(featuredDiscountData: InsertFeaturedDiscount): Promise<FeaturedDiscount> {
    const id = Date.now();
    const featuredDiscount: FeaturedDiscount = {
      id,
      ...featuredDiscountData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await db.collection(collections.featuredDiscounts).doc(id.toString()).set(featuredDiscount);
    return featuredDiscount;
  }

  // Saved discount operations
  async getSavedDiscounts(userId: number): Promise<Discount[]> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    console.log(`[Firestore] Getting saved discounts for userId: ${userId}`);
    
    const savedSnapshot = await db.collection(collections.savedDiscounts)
      .where('userId', '==', userId)
      .get();
    
    console.log(`[Firestore] Found ${savedSnapshot.docs.length} saved discount records`);
    
    const discountIds = savedSnapshot.docs.map(doc => {
      const data = doc.data();
      console.log(`[Firestore] Saved discount record: ${doc.id} -> discountId: ${data.discountId}`);
      return data.discountId;
    });
    
    if (discountIds.length === 0) {
      console.log(`[Firestore] No saved discounts found for userId ${userId}`);
      return [];
    }
    
    // Remove duplicates
    const uniqueDiscountIds = [...new Set(discountIds)];
    console.log(`[Firestore] Unique discount IDs to fetch: ${uniqueDiscountIds.length}`);
    
    // Fetch actual discounts from Deals collection
    const discounts = [];
    for (const discountId of uniqueDiscountIds) {
      try {
        const discountDoc = await db.collection('Deals').doc(discountId.toString()).get();
        if (discountDoc.exists) {
          const discountData = discountDoc.data();
          const discount = {
            id: parseInt(discountDoc.id),
            ...discountData
          } as Discount;
          console.log(`[Firestore] Successfully fetched discount: ${discount.title}`);
          discounts.push(discount);
        } else {
          console.log(`[Firestore] Discount not found in Deals collection: ${discountId}`);
        }
      } catch (error) {
        console.error(`[Firestore] Error fetching discount ${discountId}:`, error);
      }
    }
    
    console.log(`[Firestore] Returning ${discounts.length} saved discounts`);
    return discounts;
  }

  async saveDiscount(savedDiscountData: InsertSavedDiscount): Promise<SavedDiscount> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    // Check if already saved to prevent duplicates
    const existingSnapshot = await db.collection(collections.savedDiscounts)
      .where('userId', '==', savedDiscountData.userId)
      .where('discountId', '==', savedDiscountData.discountId)
      .get();
    
    if (!existingSnapshot.empty) {
      // Return existing saved discount instead of creating duplicate
      const existingDoc = existingSnapshot.docs[0];
      return {
        id: parseInt(existingDoc.id),
        ...existingDoc.data()
      } as SavedDiscount;
    }

    const id = Date.now();
    const savedDiscount: SavedDiscount = {
      id,
      ...savedDiscountData,
      createdAt: new Date()
    };
    
    await db.collection(collections.savedDiscounts).doc(id.toString()).set(savedDiscount);
    return savedDiscount;
  }

  async unsaveDiscount(userId: number, discountId: number): Promise<void> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    console.log(`[Firestore] Searching for saved discount: userId=${userId}, discountId=${discountId}`);
    
    const snapshot = await db.collection(collections.savedDiscounts)
      .where('userId', '==', userId)
      .where('discountId', '==', discountId)
      .get();
    
    console.log(`[Firestore] Found ${snapshot.docs.length} saved discount records to delete`);
    
    if (snapshot.docs.length === 0) {
      console.log(`[Firestore] No saved discount found for userId=${userId}, discountId=${discountId}`);
      return;
    }
    
    const batch = db.batch();
    snapshot.docs.forEach((doc, index) => {
      console.log(`[Firestore] Deleting saved discount document ${index + 1}: ${doc.id}`);
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    console.log(`[Firestore] Successfully deleted ${snapshot.docs.length} saved discount records`);
  }

  // Notification operations
  async getNotifications(userId: number): Promise<Notification[]> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const snapshot = await db.collection(collections.notifications).get();
    
    const notifications = snapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: parseInt(doc.id),
          title: data.title,
          message: data.message,
          type: data.type,
          userId: data.userId,
          isRead: data.isRead || false,
          relatedItemId: data.relatedItemId || null,
          createdAt: convertTimestamp(data.createdAt),
        };
      })
      .filter(notification => notification.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return notifications as Notification[];
  }

  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const id = Date.now();
    const notification: Notification = {
      id,
      ...notificationData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await db.collection(collections.notifications).doc(id.toString()).set(notification);
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db.collection(collections.notifications).doc(id.toString()).update({
      isRead: true,
      updatedAt: new Date()
    });
  }

  // Keyword alert operations
  async getKeywordAlerts(userId: number): Promise<KeywordAlert[]> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const snapshot = await db.collection(collections.keywordAlerts).get();
    
    const alerts = snapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: parseInt(doc.id),
          userId: data.userId,
          keyword: data.keyword,
          isActive: data.isActive || true,
          createdAt: convertTimestamp(data.createdAt),
        };
      })
      .filter(alert => alert.userId === userId);

    return alerts as KeywordAlert[];
  }

  async createKeywordAlert(keywordAlertData: InsertKeywordAlert): Promise<KeywordAlert> {
    const id = Date.now();
    const keywordAlert: KeywordAlert = {
      id,
      ...keywordAlertData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await db.collection(collections.keywordAlerts).doc(id.toString()).set(keywordAlert);
    return keywordAlert;
  }

  async deleteKeywordAlert(id: number): Promise<void> {
    await db.collection(collections.keywordAlerts).doc(id.toString()).delete();
  }

  async toggleKeywordAlert(id: number, isActive: boolean): Promise<void> {
    await db.collection(collections.keywordAlerts).doc(id.toString()).update({
      isActive,
      updatedAt: new Date()
    });
  }

  async checkKeywordMatches(title: string, description: string): Promise<KeywordAlert[]> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const snapshot = await db.collection(collections.keywordAlerts).get();
    const alerts = snapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: parseInt(doc.id),
          userId: data.userId,
          keyword: data.keyword,
          isActive: data.isActive || true,
          createdAt: convertTimestamp(data.createdAt),
        };
      })
      .filter(alert => alert.isActive);
    
    const text = `${title} ${description}`.toLowerCase();
    return alerts.filter(alert => 
      text.includes(alert.keyword.toLowerCase())
    ) as KeywordAlert[];
  }

  // Admin operations
  async getAllDiscountsForAdmin(): Promise<(Discount & { user?: { id: number, username: string, profileImage?: string }, position?: number, isActive?: boolean, category?: string, section?: string })[]> {
    const snapshot = await db.collection(collections.discounts)
      .orderBy('createdAt', 'desc')
      .get();
    
    const discounts = snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    })) as Discount[];

    const result = [];
    for (const discount of discounts) {
      const user = await this.getUser(discount.userId);
      result.push({
        ...discount,
        user: user ? {
          id: user.id,
          username: user.username,
          profileImage: user.profileImage
        } : undefined,
        isActive: !discount.isDiscountEnded
      });
    }
    
    return result;
  }

  async updateDiscountAdmin(id: number, updates: Partial<Discount & { position?: number, isActive?: boolean, category?: string, section?: string }>): Promise<void> {
    const { position, isActive, section, ...discountUpdates } = updates;
    
    await db.collection(collections.discounts).doc(id.toString()).update({
      ...discountUpdates,
      isDiscountEnded: isActive === false,
      updatedAt: new Date()
    });
  }

  async deleteDiscountAdmin(id: number): Promise<void> {
    await db.collection(collections.discounts).doc(id.toString()).delete();
  }

  async getAdminStats(): Promise<{ totalProducts: number, activeProducts: number, totalUsers: number, totalViews: number }> {
    const [discountsSnapshot, usersSnapshot] = await Promise.all([
      db.collection(collections.discounts).get(),
      db.collection(collections.users).get()
    ]);
    
    const totalProducts = discountsSnapshot.size;
    const activeProducts = discountsSnapshot.docs.filter(doc => 
      !doc.data().isDiscountEnded
    ).length;
    
    return {
      totalProducts,
      activeProducts,
      totalUsers: usersSnapshot.size,
      totalViews: Math.floor(Math.random() * 10000) // Mock data
    };
  }

  // Announcement operations
  async getAnnouncements(): Promise<Announcement[]> {
    const snapshot = await db.collection(collections.announcements)
      .orderBy('createdAt', 'desc')
      .get();
    
    return snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    })) as Announcement[];
  }

  async createAnnouncement(announcementData: InsertAnnouncement): Promise<Announcement> {
    const id = Date.now();
    const announcement: Announcement = {
      id,
      ...announcementData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    await db.collection(collections.announcements).doc(id.toString()).set(announcement);
    return announcement;
  }

  async updateAnnouncement(id: number, updates: Partial<Announcement>): Promise<void> {
    await db.collection(collections.announcements).doc(id.toString()).update({
      ...updates,
      updatedAt: new Date()
    });
  }

  async deleteAnnouncement(id: number): Promise<void> {
    await db.collection(collections.announcements).doc(id.toString()).delete();
  }

  // Banner operations
  async getBanners(): Promise<Banner[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    try {
      const snapshot = await db.collection(collections.banners).get();
      console.log(`[Firestore] Banner collection size: ${snapshot.size}`);
      
      const banners = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log(`[Firestore] Banner document ${doc.id}:`, data);
        
        return {
          id: parseInt(doc.id),
          ...data,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        };
      }) as Banner[];
      
      console.log(`[Firestore] Processed ${banners.length} banners`);
      return banners;
    } catch (error) {
      console.error('[Firestore] Error fetching banners:', error);
      throw error;
    }
  }

  async getBannersByCategory(category: string): Promise<Banner[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    try {
      const snapshot = await db.collection(collections.banners).get();
      console.log(`[Firestore] getBannersByCategory - Total banners: ${snapshot.size}, category: ${category}`);
      
      const banners = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: parseInt(doc.id),
          ...data,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        };
      }) as Banner[];

      // Filter by category and active status on client side
      const filteredBanners = banners.filter(banner => 
        banner.category === category && banner.isActive
      );

      console.log(`[Firestore] Filtered banners for category ${category}: ${filteredBanners.length}`);
      
      // Sort by priority
      return filteredBanners.sort((a, b) => {
        const priorityOrder = { high: 3, normal: 2, low: 1 };
        const aPriority = priorityOrder[(a.priority || 'normal') as keyof typeof priorityOrder] || 2;
        const bPriority = priorityOrder[(b.priority || 'normal') as keyof typeof priorityOrder] || 2;
        return bPriority - aPriority;
      });
    } catch (error) {
      console.error('[Firestore] Error in getBannersByCategory:', error);
      return [];
    }
  }

  async createBanner(bannerData: InsertBanner): Promise<Banner> {
    if (!db) throw new Error('Firestore not initialized');
    
    const id = Date.now();
    const banner: Banner = {
      id,
      ...bannerData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    console.log('[Firestore] Creating banner with data:', banner);
    
    try {
      await db.collection(collections.banners).doc(id.toString()).set(banner);
      console.log('[Firestore] Banner created successfully with ID:', id);
      return banner;
    } catch (error) {
      console.error('[Firestore] Error creating banner:', error);
      throw error;
    }
  }

  async updateBanner(id: number, updates: Partial<Banner>): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    
    await db.collection(collections.banners).doc(id.toString()).update({
      ...updates,
      updatedAt: new Date()
    });
  }

  async deleteBanner(id: number): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    await db.collection(collections.banners).doc(id.toString()).delete();
  }

  // Premium membership application methods
  async createPremiumApplication(applicationData: InsertPremiumApplication): Promise<PremiumApplication> {
    if (!db) throw new Error('Database not initialized');
    
    const applicationCollection = db.collection('PremiumApplications');
    const id = Date.now();
    
    const application: PremiumApplication = {
      id,
      userId: applicationData.userId,
      planType: applicationData.planType,
      status: "pending",
      applicationDate: new Date(),
      approvedDate: null,
      approvedBy: null,
      rejectionReason: null,
      paymentAmount: applicationData.paymentAmount || null,
      paymentStatus: "pending",
    };

    await applicationCollection.doc(id.toString()).set(application);
    return application;
  }

  async getPremiumApplications(status?: string): Promise<PremiumApplication[]> {
    if (!db) throw new Error('Database not initialized');
    
    const applicationCollection = db.collection('PremiumApplications');
    let query = applicationCollection.orderBy('applicationDate', 'desc');
    
    if (status) {
      query = query.where('status', '==', status);
    }
    
    const snapshot = await query.get();
    
    return snapshot.docs.map(doc => ({
      id: parseInt(doc.id),
      ...doc.data()
    } as PremiumApplication));
  }

  async approvePremiumApplication(applicationId: number, approvedBy: string): Promise<void> {
    if (!db) throw new Error('Database not initialized');
    
    const applicationCollection = db.collection('PremiumApplications');
    const userCollection = db.collection(collections.users);
    
    // Get application
    const appDoc = await applicationCollection.doc(applicationId.toString()).get();
    if (!appDoc.exists) {
      throw new Error('Application not found');
    }
    
    const appData = appDoc.data() as PremiumApplication;
    
    // Update application status
    await applicationCollection.doc(applicationId.toString()).update({
      status: 'approved',
      approvedDate: new Date(),
      approvedBy: approvedBy
    });
    
    // Update user membership
    await userCollection.doc(appData.userId.toString()).update({
      membershipType: appData.planType,
      membershipStatus: 'active',
      membershipExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
      weeklyAdsUsed: 0,
      weeklyAdsResetDate: this.getNextWeekReset()
    });
  }

  async rejectPremiumApplication(applicationId: number, rejectionReason: string): Promise<void> {
    if (!db) throw new Error('Database not initialized');
    
    const applicationCollection = db.collection('PremiumApplications');
    
    await applicationCollection.doc(applicationId.toString()).update({
      status: 'rejected',
      rejectionReason: rejectionReason
    });
  }

  // Weekly ad limit management
  async checkWeeklyAdLimit(userId: number): Promise<{ canPost: boolean; adsUsed: number; limit: number }> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if reset date has passed
    const now = new Date();
    const resetDate = user.weeklyAdsResetDate;
    
    if (!resetDate || now > resetDate) {
      await this.resetWeeklyAds(userId);
      return { canPost: true, adsUsed: 0, limit: this.getAdLimit(user.membershipType) };
    }

    const limit = this.getAdLimit(user.membershipType);
    const adsUsed = user.weeklyAdsUsed || 0;
    
    return {
      canPost: adsUsed < limit,
      adsUsed,
      limit
    };
  }

  async incrementWeeklyAds(userId: number): Promise<void> {
    if (!db) throw new Error('Database not initialized');
    
    const userCollection = db.collection(collections.users);
    const user = await this.getUser(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    await userCollection.doc(userId.toString()).update({
      weeklyAdsUsed: (user.weeklyAdsUsed || 0) + 1
    });
  }

  private async resetWeeklyAds(userId: number): Promise<void> {
    if (!db) throw new Error('Database not initialized');
    
    const userCollection = db.collection(collections.users);
    
    await userCollection.doc(userId.toString()).update({
      weeklyAdsUsed: 0,
      weeklyAdsResetDate: this.getNextWeekReset()
    });
  }

  private getNextWeekReset(): Date {
    const now = new Date();
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + (1 + 7 - now.getDay()) % 7); // Next Monday
    nextMonday.setHours(0, 0, 0, 0);
    return nextMonday;
  }

  private getAdLimit(membershipType: string | null): number {
    switch (membershipType) {
      case 'premium':
        return 10; // 10 ads per week for premium (increased for testing)
      case 'business':
        return 20; // 20 ads per week for business
      default:
        return 5; // 5 ads per week for free users
    }
  }

  // Utility methods
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  // Follow methods
  async followUser(followerId: number, followingId: number): Promise<Follow> {
    if (!db) throw new Error('Firestore not initialized');
    
    // Prevent self-following
    if (followerId === followingId) {
      throw new Error('사용자는 자기 자신을 팔로우할 수 없습니다');
    }
    
    const id = Date.now();
    const follow: Follow = {
      id,
      followerId,
      followingId,
      createdAt: new Date()
    };
    
    await db.collection(collections.follows).doc(id.toString()).set(follow);
    return follow;
  }

  async unfollowUser(followerId: number, followingId: number): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection(collections.follows)
      .where('followerId', '==', followerId)
      .where('followingId', '==', followingId)
      .get();
    
    if (!snapshot.empty) {
      await snapshot.docs[0].ref.delete();
    }
  }

  async isFollowing(followerId: number, followingId: number): Promise<boolean> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection(collections.follows)
      .where('followerId', '==', followerId)
      .where('followingId', '==', followingId)
      .limit(1)
      .get();
    
    return !snapshot.empty;
  }

  async getFollowers(userId: number): Promise<(Follow & { follower: User })[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection(collections.follows)
      .where('followingId', '==', userId)
      .get();
    
    const followersWithUser = [];
    for (const doc of snapshot.docs) {
      const followData = { id: parseInt(doc.id), ...doc.data() } as Follow;
      const followerUser = await this.getUser(followData.followerId);
      if (followerUser) {
        followersWithUser.push({
          ...followData,
          follower: followerUser
        });
      }
    }
    
    return followersWithUser;
  }

  async getFollowing(userId: number): Promise<(Follow & { following: User })[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection(collections.follows)
      .where('followerId', '==', userId)
      .get();
    
    const followingWithUser = [];
    for (const doc of snapshot.docs) {
      const followData = { id: parseInt(doc.id), ...doc.data() } as Follow;
      const followingUser = await this.getUser(followData.followingId);
      if (followingUser) {
        followingWithUser.push({
          ...followData,
          following: followingUser
        });
      }
    }
    
    return followingWithUser;
  }

  async getFollowCounts(userId: number): Promise<{ followers: number; following: number }> {
    if (!db) throw new Error('Firestore not initialized');
    
    const [followersSnapshot, followingSnapshot] = await Promise.all([
      db.collection(collections.follows).where('followingId', '==', userId).get(),
      db.collection(collections.follows).where('followerId', '==', userId).get()
    ]);
    
    return {
      followers: followersSnapshot.size,
      following: followingSnapshot.size
    };
  }

  async searchDiscounts(query: string, sortBy: string = 'latest', category?: string): Promise<(Discount & { distance: number })[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    console.log(`[Search] Searching for: "${query}", sortBy: ${sortBy}, category: ${category}`);
    
    // Get all active deals - load from full collection since isActive filter may not work properly
    const snapshot = await db.collection('Deals')
      .get();

    const results = [];
    const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 0);
    
    console.log(`[Search] Total documents in collection: ${snapshot.size}`);
    
    snapshot.forEach(doc => {
      const data = doc.data();
      
      // Check data availability first
      const title = (data.title || '').toLowerCase();
      
      // Log all titles for debugging
      if (title.includes('스마트폰') || title.includes('스마트') || title.includes('폰')) {
        console.log(`[Search] Found potential match: "${data.title}", isActive: ${data.isActive}`);
      }
      
      // Skip inactive deals
      if (!data.isActive) return;
      
      const description = (data.description || '').toLowerCase();
      const storeName = (data.storeName || '').toLowerCase();
      const dealCategory = (data.category || '').toLowerCase();
      
      // Check if any search term matches title, description, or store name
      const matches = searchTerms.some(term => 
        title.includes(term) || 
        description.includes(term) || 
        storeName.includes(term)
      );
      
      if (matches) {
        console.log(`[Search] Match found: "${title}" contains search term`);
      }
      
      if (!matches) return;
      
      // Filter by category if specified
      if (category && category !== 'all') {
        const categoryMap: { [key: string]: string } = {
          'electronics-furniture': '가전/가구',
          'fashion-beauty': '패션/미용',
          'food-health': '식료/건강',
          'computer-games': '컴퓨터/게임',
          'travel-sports': '여행/스포츠',
          'kids': '유아동/키즈',
          'finance': '금융',
          'education': '교육',
          'pets-other': '반려동물/기타',
          'international': '해외직구'
        };
        
        const koreanCategory = categoryMap[category];
        if (koreanCategory && dealCategory !== koreanCategory) {
          return;
        }
      }
      
      const discount = {
        id: parseInt(doc.id),
        title: data.title,
        description: data.description,
        originalPrice: data.originalPrice,
        discountPrice: data.discountPrice,
        discountPercentage: data.discountPercentage,
        category: data.category,
        storeName: data.storeName,
        imageUrl: data.imageUrl,
        latitude: data.latitude,
        longitude: data.longitude,
        userId: data.userId,
        likes: data.likes || 0,
        dislikes: data.dislikes || 0,
        comments: data.comments || 0,
        views: data.views || 0,
        isActive: data.isActive,
        isPremium: data.isPremium || false,
        createdAt: convertTimestamp(data.createdAt),
        expiresAt: convertTimestamp(data.expiresAt),
        discountEndedBy: data.discountEndedBy,
        discountEndedAt: data.discountEndedAt ? convertTimestamp(data.discountEndedAt) : null,
        additionalImages: data.additionalImages || null,
        saleStartDate: data.saleStartDate ? convertTimestamp(data.saleStartDate) : null,
        saleEndDate: data.saleEndDate ? convertTimestamp(data.saleEndDate) : null,
        websiteUrl: data.websiteUrl || null,
        contactInfo: data.contactInfo || null,
        address: data.address || null,
        minPurchaseAmount: data.minPurchaseAmount || null,
        maxDiscountAmount: data.maxDiscountAmount || null,
        distance: 0 // Default distance for search results
      };
      
      results.push(discount);
    });

    // Sort results
    if (sortBy === 'popular') {
      results.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sortBy === 'price') {
      results.sort((a, b) => a.discountPrice - b.discountPrice);
    } else {
      // Default to latest
      results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    
    console.log(`[Search] Found ${results.length} results for query: "${query}"`);
    return results;
  }

  // Search Terms Management
  async getSearchTerms(): Promise<SearchTerm[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    try {
      const snapshot = await db.collection('SearchTerms').get();
      
      const searchTerms: SearchTerm[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        searchTerms.push({
          id: parseInt(doc.id),
          term: data.term,
          searchCount: data.searchCount || 0,
          category: data.category,
          isActive: data.isActive ?? true,
          priority: data.priority || null,
          clickCount: data.clickCount || 0,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        });
      });
      
      return searchTerms;
    } catch (error) {
      console.log('[SearchTerms] Collection empty or error, returning empty array');
      return [];
    }
  }

  async createSearchTerm(searchTermData: InsertSearchTerm): Promise<SearchTerm> {
    if (!db) throw new Error('Firestore not initialized');
    
    const id = Date.now();
    const searchTerm = {
      id,
      term: searchTermData.term,
      searchCount: 0,
      category: searchTermData.category,
      isActive: searchTermData.isActive ?? true,
      priority: searchTermData.priority || null,
      clickCount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('SearchTerms').doc(id.toString()).set({
      ...searchTerm,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    return searchTerm;
  }

  async updateSearchTerm(id: number, updates: Partial<SearchTerm>): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    
    await db.collection('SearchTerms').doc(id.toString()).update({
      ...updates,
      updatedAt: new Date()
    });
  }

  async deleteSearchTerm(id: number): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    
    await db.collection('SearchTerms').doc(id.toString()).delete();
  }

  async incrementSearchCount(term: string): Promise<void> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection('SearchTerms')
      .where('term', '==', term)
      .limit(1)
      .get();
    
    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      const currentCount = doc.data().searchCount || 0;
      await doc.ref.update({
        searchCount: currentCount + 1,
        updatedAt: new Date()
      });
    } else {
      // Create new search term if it doesn't exist
      await this.createSearchTerm({
        term,
        category: 'general',
        isActive: true
      });
    }
  }

  async getPopularSearchTerms(limit: number = 10): Promise<SearchTerm[]> {
    if (!db) throw new Error('Firestore not initialized');
    
    const snapshot = await db.collection('SearchTerms')
      .where('isActive', '==', true)
      .orderBy('searchCount', 'desc')
      .limit(limit)
      .get();
    
    const searchTerms: SearchTerm[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      searchTerms.push({
        id: parseInt(doc.id),
        term: data.term,
        searchCount: data.searchCount || 0,
        category: data.category,
        priority: data.priority || null,
        clickCount: data.clickCount || 0,
        isActive: data.isActive ?? true,
        createdAt: convertTimestamp(data.createdAt),
        updatedAt: convertTimestamp(data.updatedAt)
      } as SearchTerm);
    });
    
    return searchTerms;
  }

  // Support message operations
  async createSupportMessage(messageData: InsertSupportMessage): Promise<SupportMessage> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const messageId = Date.now();
    const message: SupportMessage = {
      ...messageData,
      id: messageId,
      status: 'pending',
      priority: 'normal',
      adminResponse: null,
      adminId: null,
      respondedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection(collections.SupportMessages).doc(messageId.toString()).set(message);
    return message;
  }

  async getSupportMessages(status?: string): Promise<SupportMessage[]> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    let query = db.collection(collections.SupportMessages);
    
    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    const messages: SupportMessage[] = [];

    snapshot.forEach(doc => {
      const data = doc.data();
      messages.push({
        id: parseInt(doc.id),
        userId: data.userId || null,
        name: data.name,
        email: data.email,
        category: data.category,
        subject: data.subject,
        message: data.message,
        status: data.status || 'pending',
        priority: data.priority || 'normal',
        adminResponse: data.adminResponse || null,
        adminId: data.adminId || null,
        respondedAt: data.respondedAt ? data.respondedAt.toDate() : null,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      });
    });

    return messages;
  }

  async updateSupportMessage(id: number, updates: Partial<SupportMessage>): Promise<void> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const messageRef = db.collection(collections.SupportMessages).doc(id.toString());
    await messageRef.update({
      ...updates,
      updatedAt: new Date(),
    });
  }

  async getSupportMessage(id: number): Promise<SupportMessage | undefined> {
    if (!db) {
      throw new Error('Firestore not initialized');
    }

    const doc = await db.collection(collections.SupportMessages).doc(id.toString()).get();
    
    if (!doc.exists) {
      return undefined;
    }

    const data = doc.data()!;
    return {
      id: parseInt(doc.id),
      userId: data.userId || null,
      name: data.name,
      email: data.email,
      category: data.category,
      subject: data.subject,
      message: data.message,
      status: data.status || 'pending',
      priority: data.priority || 'normal',
      adminResponse: data.adminResponse || null,
      adminId: data.adminId || null,
      respondedAt: data.respondedAt ? data.respondedAt.toDate() : null,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    };
  }
}