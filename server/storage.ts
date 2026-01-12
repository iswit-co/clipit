import {
  users,
  stores,
  discounts,
  featuredDiscounts,
  savedDiscounts,
  notifications,
  announcements,
  follows,
  type User,
  type InsertUser,
  type Store,
  type InsertStore,
  type Discount,
  type InsertDiscount,
  type FeaturedDiscount,
  type InsertFeaturedDiscount,
  type SavedDiscount,
  type InsertSavedDiscount,
  type Notification,
  type InsertNotification,
  type Announcement,
  type InsertAnnouncement,
  type KeywordAlert,
  type InsertKeywordAlert,
  type Follow,
  type InsertFollow,
  type Banner,
  type InsertBanner,
  type SearchTerm,
  type InsertSearchTerm,
  type SupportMessage,
  type InsertSupportMessage,
} from "@shared/schema";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUserProfile(id: number): Promise<User | undefined>;
  updateUserProfile(id: number, updates: { username?: string; bio?: string }): Promise<void>;
  updateUserProfileImage(id: number, imageUrl: string): Promise<void>;
  
  // Admin user management
  getAllUsersForAdmin(): Promise<User[]>;
  updateUserMembership(id: number, membershipType: string, membershipExpiry?: Date): Promise<void>;
  
  // Store operations
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  getNewStores(): Promise<Store[]>;
  getStoresByLocation(lat: number, lng: number, radius: number): Promise<(Store & { distance: number })[]>;
  
  // Discount operations
  getDiscount(id: number): Promise<Discount | undefined>;
  getDiscountWithUser(id: number): Promise<(Discount & { user: User }) | undefined>;
  createDiscount(discount: InsertDiscount): Promise<Discount>;
  endDiscount(discountId: number, endedBy: string): Promise<void>;
  getHotDeals(): Promise<(Discount & { distance: number })[]>;
  getPremiumDeals(category?: string, sortBy?: string): Promise<(Discount & { distance: number })[]>;
  getUserSharedDeals(category?: string, sortBy?: string): Promise<(Discount & { user: { id: number, username: string, profileImage?: string } })[]>;
  getUserUploads(userId: number): Promise<Discount[]>;
  getDiscountsByCategory(category: string, sortBy?: string): Promise<(Discount & { distance: number })[]>;
  
  // Featured discount operations
  getFeaturedDiscounts(): Promise<FeaturedDiscount[]>;
  createFeaturedDiscount(featuredDiscount: InsertFeaturedDiscount): Promise<FeaturedDiscount>;
  
  // Saved discount operations
  getSavedDiscounts(userId: number): Promise<Discount[]>;
  saveDiscount(savedDiscount: InsertSavedDiscount): Promise<SavedDiscount>;
  unsaveDiscount(userId: number, discountId: number): Promise<void>;
  
  // Notification operations
  getNotifications(userId: number): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<void>;

  // Keyword alert operations
  getKeywordAlerts(userId: number): Promise<KeywordAlert[]>;
  createKeywordAlert(keywordAlert: InsertKeywordAlert): Promise<KeywordAlert>;
  deleteKeywordAlert(id: number): Promise<void>;
  toggleKeywordAlert(id: number, isActive: boolean): Promise<void>;
  checkKeywordMatches(title: string, description: string): Promise<KeywordAlert[]>;

  // Admin operations
  getAllDiscountsForAdmin(): Promise<(Discount & { user?: { id: number, username: string, profileImage?: string }, position?: number, isActive?: boolean, category?: string, section?: string })[]>;
  updateDiscountAdmin(id: number, updates: Partial<Discount & { position?: number, isActive?: boolean, category?: string, section?: string }>): Promise<void>;
  deleteDiscountAdmin(id: number): Promise<void>;
  getAdminStats(): Promise<{ totalProducts: number, activeProducts: number, totalUsers: number, totalViews: number }>;

  // Announcement operations
  getAnnouncements(): Promise<Announcement[]>;
  createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement>;
  updateAnnouncement(id: number, updates: Partial<Announcement>): Promise<void>;
  deleteAnnouncement(id: number): Promise<void>;

  // Banner operations
  getBanners(): Promise<Banner[]>;
  getBannersByCategory(category: string): Promise<Banner[]>;
  createBanner(banner: InsertBanner): Promise<Banner>;
  updateBanner(id: number, updates: Partial<Banner>): Promise<void>;
  deleteBanner(id: number): Promise<void>;

  // Follow operations
  followUser(followerId: number, followingId: number): Promise<Follow>;
  unfollowUser(followerId: number, followingId: number): Promise<void>;
  isFollowing(followerId: number, followingId: number): Promise<boolean>;
  getFollowers(userId: number): Promise<(Follow & { follower: User })[]>;
  getFollowing(userId: number): Promise<(Follow & { following: User })[]>;
  getFollowCounts(userId: number): Promise<{ followers: number; following: number }>;

  // Search term operations
  getSearchTerms(): Promise<SearchTerm[]>;
  createSearchTerm(searchTerm: InsertSearchTerm): Promise<SearchTerm>;
  updateSearchTerm(id: number, updates: Partial<SearchTerm>): Promise<void>;
  deleteSearchTerm(id: number): Promise<void>;
  getPopularSearchTerms(limit: number): Promise<SearchTerm[]>;
  incrementSearchCount(term: string): Promise<void>;

  // Support message operations
  createSupportMessage(supportMessage: InsertSupportMessage): Promise<SupportMessage>;
  getSupportMessages(status?: string): Promise<SupportMessage[]>;
  getSupportMessage(id: number): Promise<SupportMessage | undefined>;
  updateSupportMessage(id: number, updates: Partial<SupportMessage>): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private stores: Map<number, Store>;
  private discounts: Map<number, Discount>;
  private featuredDiscounts: Map<number, FeaturedDiscount>;
  private savedDiscounts: Map<number, SavedDiscount>;
  private notifications: Map<number, Notification>;
  private announcements: Map<number, Announcement>;
  private banners: Map<number, Banner>;
  private keywordAlerts: Map<number, KeywordAlert>;
  private follows: Map<number, Follow>;

  private currentUserId: number;
  private currentStoreId: number;
  private currentDiscountId: number;
  private currentFeaturedDiscountId: number;
  private currentSavedDiscountId: number;
  private currentNotificationId: number;
  private currentAnnouncementId: number;
  private currentBannerId: number;
  private currentKeywordAlertId: number;
  private currentFollowId: number;

  constructor() {
    this.users = new Map();
    this.stores = new Map();
    this.discounts = new Map();
    this.featuredDiscounts = new Map();
    this.savedDiscounts = new Map();
    this.notifications = new Map();
    this.announcements = new Map();
    this.banners = new Map();
    this.keywordAlerts = new Map();
    this.follows = new Map();

    this.currentUserId = 1;
    this.currentStoreId = 1;
    this.currentDiscountId = 1;
    this.currentFeaturedDiscountId = 1;
    this.currentSavedDiscountId = 1;
    this.currentNotificationId = 1;
    this.currentAnnouncementId = 1;
    this.currentBannerId = 1;
    this.currentKeywordAlertId = 1;
    this.currentFollowId = 1;

    // Initialize with sample data
    this.initializeData();
  }

  // Initialize with basic data for development
  private initializeData(): void {
    // Create sample users
    const user1: User = {
      id: 1,
      username: "할인왕123",
      kakaoId: null,
      email: null,
      profileImage: "https://api.dicebear.com/7.x/adventurer/svg?seed=user1",
      membershipType: "premium",
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: new Date()
    };
    this.users.set(1, user1);
    
    const user2: User = {
      id: 2,
      username: "쇼핑마니아",
      kakaoId: null,
      email: null,
      profileImage: "https://api.dicebear.com/7.x/adventurer/svg?seed=user2",
      membershipType: "premium",
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: new Date()
    };
    this.users.set(2, user2);
    
    // 일반 회원 사용자 추가 (새 상품 등록용)
    const user3: User = {
      id: 3,
      username: "일반사용자",
      kakaoId: null,
      email: null,
      profileImage: null,
      membershipType: null,
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: new Date()
    };
    this.users.set(3, user3);
    this.currentUserId = 4;

    // Create sample discounts for each category
    const sampleDiscounts = [
      // 가전/가구
      {
        title: "아이패드 프로 11인치",
        storeName: "애플스토어 강남",
        description: "아이패드 프로 M2 모델 40% 할인 행사",
        imageUrl: "https://images.unsplash.com/photo-1585790050230-5dd28404ccb9",
        originalPrice: 1350000,
        discountPrice: 810000,
        category: "가전/가구"
      },
      {
        title: "LG 올레드 TV 65인치",
        storeName: "하이마트 홍대점",
        description: "LG 올레드 C3 65인치 25% 할인",
        imageUrl: "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1",
        originalPrice: 2800000,
        discountPrice: 2100000,
        category: "가전/가구"
      },
      {
        title: "에르고 오피스 체어",
        storeName: "한샘 가구매장",
        description: "인체공학 오피스 체어 30% 할인",
        imageUrl: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7",
        originalPrice: 850000,
        discountPrice: 595000,
        category: "가전/가구"
      },
      
      // 패션/미용
      {
        title: "나이키 에어포스 1",
        storeName: "나이키 명동점",
        description: "나이키 에어포스 1 화이트 50% 할인",
        imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
        originalPrice: 129000,
        discountPrice: 64500,
        category: "패션/미용"
      },
      {
        title: "에스티로더 파운데이션",
        storeName: "올리브영 홍대점",
        description: "에스티로더 더블웨어 파운데이션 30% 할인",
        imageUrl: "https://images.unsplash.com/photo-1586495777744-4413f21062fa",
        originalPrice: 55000,
        discountPrice: 38500,
        category: "패션/미용"
      },
      {
        title: "유니클로 울 코트",
        storeName: "유니클로 강남점",
        description: "유니클로 프리미엄 울 코트 40% 할인",
        imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3",
        originalPrice: 129000,
        discountPrice: 77400,
        category: "패션/미용"
      },
      
      // 식품/건강
      {
        title: "한우 등심 1kg",
        storeName: "롯데마트 서울역점",
        description: "한우 등심 1등급 50% 할인 특가",
        imageUrl: "https://images.unsplash.com/photo-1603048297172-c92544798d5a",
        originalPrice: 120000,
        discountPrice: 60000,
        category: "식품/건강"
      },
      {
        title: "프로틴 보충제 5kg",
        storeName: "GNC 강남점",
        description: "웨이 프로틴 5kg 대용량 30% 할인",
        imageUrl: "https://images.unsplash.com/photo-1593095948071-474c5cc2989d",
        originalPrice: 150000,
        discountPrice: 105000,
        category: "식품/건강"
      },
      {
        title: "유기농 과일 세트",
        storeName: "이마트 용산점",
        description: "유기농 사과, 배, 포도 세트 40% 할인",
        imageUrl: "https://images.unsplash.com/photo-1619566636858-adf3ef46400b",
        originalPrice: 35000,
        discountPrice: 21000,
        category: "식품/건강"
      },
      
      // 컴퓨터/게임
      {
        title: "MacBook Pro 14인치",
        storeName: "애플스토어 홍대",
        description: "MacBook Pro M3 모델 15% 할인",
        imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8",
        originalPrice: 2690000,
        discountPrice: 2286500,
        category: "컴퓨터/게임"
      },
      {
        title: "PlayStation 5",
        storeName: "게임메카 용산점",
        description: "PlayStation 5 콘솔 20% 할인",
        imageUrl: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db",
        originalPrice: 698000,
        discountPrice: 558400,
        category: "컴퓨터/게임"
      },
      {
        title: "로지텍 MX 마스터 3",
        storeName: "컴퓨존 강남점",
        description: "로지텍 무선 마우스 25% 할인",
        imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46",
        originalPrice: 139000,
        discountPrice: 104250,
        category: "컴퓨터/게임"
      },
      
      // 여행/스포츠
      {
        title: "제주도 3박4일 패키지",
        storeName: "하나투어",
        description: "제주도 리조트 숙박 포함 30% 할인",
        imageUrl: "https://images.unsplash.com/photo-1516690561799-46d8f74f9abf",
        originalPrice: 450000,
        discountPrice: 315000,
        category: "여행/스포츠"
      },
      {
        title: "아디다스 런닝화",
        storeName: "아디다스 홍대점",
        description: "아디다스 울트라부스트 35% 할인",
        imageUrl: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519",
        originalPrice: 220000,
        discountPrice: 143000,
        category: "여행/스포츠"
      },
      {
        title: "요가매트 프리미엄",
        storeName: "스포츠몬스터",
        description: "요가매트 고급형 45% 할인",
        imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b",
        originalPrice: 89000,
        discountPrice: 49000,
        category: "여행/스포츠"
      }
    ];

    // Add all sample discounts
    sampleDiscounts.forEach((discountData, index) => {
      const discount: Discount = {
        id: index + 1,
        title: discountData.title,
        storeName: discountData.storeName,
        description: discountData.description,
        imageUrl: discountData.imageUrl,
        originalPrice: discountData.originalPrice,
        discountPrice: discountData.discountPrice,
        category: discountData.category,
        latitude: 37.5172 + (Math.random() - 0.5) * 0.1,
        longitude: 127.0286 + (Math.random() - 0.5) * 0.1,
        additionalImages: null,
        websiteUrl: null,
        saleStartDate: null,
        saleEndDate: null,
        likes: Math.floor(Math.random() * 50) + (sampleDiscounts.length - index) * 10,
        dislikes: Math.floor(Math.random() * 15) + 1,
        comments: Math.floor(Math.random() * 10),
        isDiscountEnded: false,
        discountEndedBy: null,
        discountEndedAt: null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        userId: (index % 3) + 1, // 이제 일반 회원(ID 3)도 포함
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
      };
      this.discounts.set(index + 1, discount);
    });
    
    this.currentDiscountId = sampleDiscounts.length + 1;

    // Initialize announcements
    const sampleAnnouncements = [
      {
        title: "프리미엄 멤버십 출시 안내",
        content: "CLIPIT 프리미엄 멤버십이 출시되었습니다. 더 많은 혜택을 누려보세요!",
        priority: "important",
        isVisible: true
      },
      {
        title: "시스템 점검 안내",
        content: "2024년 6월 10일 새벽 2시-4시 시스템 점검이 예정되어 있습니다.",
        priority: "normal",
        isVisible: true
      }
    ];

    sampleAnnouncements.forEach((announcementData, index) => {
      const announcement: Announcement = {
        id: index + 1,
        title: announcementData.title,
        content: announcementData.content,
        priority: announcementData.priority,
        isVisible: announcementData.isVisible,
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
      };
      this.announcements.set(index + 1, announcement);
    });

    this.currentAnnouncementId = sampleAnnouncements.length + 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { 
      ...insertUser, 
      id, 
      kakaoId: null,
      email: null,
      profileImage: insertUser.profileImage || null,
      membershipType: null,
      membershipExpiry: null,
      totalUploads: 0, 
      totalLikes: 0, 
      totalSaved: 0, 
      points: 0,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async getUserProfile(id: number): Promise<User | undefined> {
    return this.getUser(id);
  }

  async updateUserProfile(id: number, updates: { username?: string; bio?: string }): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      if (updates.username) user.username = updates.username;
      // Note: bio field doesn't exist in the current schema, but we'll handle it for future compatibility
      this.users.set(id, user);
    }
  }

  async updateUserProfileImage(id: number, imageUrl: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.profileImage = imageUrl;
      this.users.set(id, user);
    }
  }

  async getStore(id: number): Promise<Store | undefined> {
    return this.stores.get(id);
  }

  async createStore(insertStore: InsertStore): Promise<Store> {
    const id = this.currentStoreId++;
    const store: Store = { 
      ...insertStore, 
      id, 
      openingEvent: insertStore.openingEvent || null,
      isNew: true, 
      createdAt: new Date() 
    };
    this.stores.set(id, store);
    return store;
  }

  async getNewStores(): Promise<Store[]> {
    // 내주변 핫딜용 샘플 데이터 3개 생성
    const nearbyDeals = [
      {
        id: 101,
        name: "🔥 강남 CGV 팝콘 세트 50% 할인!",
        description: "CGV 강남점에서 팝콘+음료 세트가 무려 50% 할인! 오늘 하루만 특가로 진행됩니다 🍿",
        imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
        latitude: 37.4979,
        longitude: 127.0276,
        distance: 0.8,
        address: "서울시 강남구 테헤란로 123",
        openingEvent: "팝콘+음료 세트 특가",
        isNew: true,
        createdAt: new Date()
      },
      {
        id: 102,
        name: "✨ 신논현역 카페 아메리카노 1+1",
        description: "신논현역 바로 앞 감성카페에서 아메리카노 주문시 한 잔 더! 분위기 좋은 곳이에요 ☕",
        imageUrl: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=400",
        latitude: 37.5040,
        longitude: 127.0244,
        distance: 1.2,
        address: "서울시 강남구 논현로 456",
        openingEvent: "아메리카노 1+1 이벤트",
        isNew: true,
        createdAt: new Date()
      },
      {
        id: 103,
        name: "🍕 역삼동 피자집 라지사이즈 30% 할인",
        description: "역삼동 맛집 피자헤븐에서 라지사이즈 피자 주문시 30% 할인! 치즈가 진짜 쭉쭉 늘어나요",
        imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400",
        latitude: 37.5009,
        longitude: 127.0363,
        distance: 1.8,
        address: "서울시 강남구 역삼로 789",
        openingEvent: "라지사이즈 피자 30% 할인",
        isNew: true,
        createdAt: new Date()
      }
    ];

    return nearbyDeals;
  }

  async getStoresByLocation(lat: number, lng: number, radius: number): Promise<(Store & { distance: number })[]> {
    return Array.from(this.stores.values()).map(store => ({
      ...store,
      distance: this.calculateDistance(lat, lng, store.latitude, store.longitude)
    })).filter(store => store.distance <= radius);
  }

  async getDiscount(id: number): Promise<Discount | undefined> {
    return this.discounts.get(id);
  }

  async getDiscountWithUser(id: number): Promise<(Discount & { user: User }) | undefined> {
    const discount = this.discounts.get(id);
    if (!discount) return undefined;
    
    const user = discount.userId ? this.users.get(discount.userId) : null;
    const defaultUser = this.users.get(1); // 기본 사용자

    const userData = user || defaultUser;
    return { 
      ...discount, 
      user: userData || {
        id: 1,
        username: "익명",
        kakaoId: null,
        email: null,
        profileImage: null,
        membershipType: "free",
        membershipExpiry: null,
        totalUploads: 0,
        totalLikes: 0,
        totalSaved: 0,
        points: 0,
        createdAt: new Date()
      }
    };
  }

  async createDiscount(insertDiscount: InsertDiscount): Promise<Discount> {
    const id = this.currentDiscountId++;
    const discount: Discount = { 
      title: insertDiscount.title,
      storeName: insertDiscount.storeName,
      description: insertDiscount.description,
      imageUrl: insertDiscount.imageUrl,
      originalPrice: insertDiscount.originalPrice,
      discountPrice: insertDiscount.discountPrice,
      category: insertDiscount.category,
      id, 
      additionalImages: null,
      websiteUrl: null,
      latitude: insertDiscount.latitude || null,
      longitude: insertDiscount.longitude || null,
      userId: insertDiscount.userId ?? null,
      saleStartDate: null,
      saleEndDate: null,
      likes: 0,
      dislikes: 0,
      comments: 0,
      isDiscountEnded: false,
      discountEndedBy: null,
      discountEndedAt: null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date() 
    };
    this.discounts.set(id, discount);
    
    // Increase user's total uploads
    if (discount.userId) {
      const user = this.users.get(discount.userId);
      if (user && user.totalUploads !== null) {
        user.totalUploads += 1;
        this.users.set(user.id, user);
      }
    }
    
    return discount;
  }

  async endDiscount(discountId: number, endedBy: string): Promise<void> {
    const discount = this.discounts.get(discountId);
    if (discount) {
      discount.isDiscountEnded = true;
      discount.discountEndedBy = endedBy;
      discount.discountEndedAt = new Date();
      this.discounts.set(discountId, discount);
    }
  }

  async getHotDeals(): Promise<(Discount & { distance: number })[]> {
    const activeDiscounts = Array.from(this.discounts.values())
      .filter(discount => !discount.isDiscountEnded)
      .sort((a, b) => (b.likes || 0) - (a.likes || 0));
    
    return activeDiscounts.map(discount => ({
      ...discount,
      distance: 2.5 // Mock distance for development
    }));
  }

  async getPremiumDeals(category?: string, sortBy: string = 'latest'): Promise<(Discount & { distance: number })[]> {
    let activeDiscounts = Array.from(this.discounts.values())
      .filter(discount => !discount.isDiscountEnded)
      .filter(discount => {
        // 프리미엄 회원의 상품만 표시
        const user = discount.userId ? this.users.get(discount.userId) : null;
        return user?.membershipType === 'premium';
      });
    
    // 카테고리별 필터링
    if (category) {
      const categoryMapping: { [key: string]: string } = {
        'electronics-furniture': '가전/가구',
        'fashion-beauty': '패션/뷰티', 
        'food-health': '식품/건강',
        'computer-games': '컴퓨터/게임',
        'travel-sports': '여행/스포츠',
        'kids': '키즈',
        'finance': '금융',
        'education': '교육',
        'pets-other': '애완동물/기타',
        'international': '해외'
      };
      
      const koreanCategory = categoryMapping[category];
      if (koreanCategory) {
        activeDiscounts = activeDiscounts.filter(discount => discount.category === koreanCategory);
      }
    }
    
    // Sort based on sortBy parameter
    if (sortBy === 'popular') {
      activeDiscounts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sortBy === 'discount') {
      activeDiscounts.sort((a, b) => {
        const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
        const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
        return discountB - discountA;
      });
    } else {
      // Default: latest (newest first)
      activeDiscounts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    
    return activeDiscounts.map(discount => ({
      ...discount,
      distance: 2.5 // Mock distance for development
    }));
  }

  async getUserSharedDeals(category?: string, sortBy: string = 'latest'): Promise<(Discount & { user: { id: number, username: string, profileImage?: string } })[]> {
    let activeDiscounts = Array.from(this.discounts.values())
      .filter(discount => !discount.isDiscountEnded)
      .filter(discount => {
        // 프리미엄 회원의 상품은 커뮤니티 공유에서 제외
        const user = discount.userId ? this.users.get(discount.userId) : null;
        return user?.membershipType !== 'premium';
      });
    
    // 카테고리별 필터링
    if (category) {
      const categoryMapping: { [key: string]: string } = {
        'electronics-furniture': '가전/가구',
        'fashion-beauty': '패션/뷰티', 
        'food-health': '식품/건강',
        'computer-games': '컴퓨터/게임',
        'travel-sports': '여행/스포츠',
        'kids': '키즈',
        'finance': '금융',
        'education': '교육',
        'pets-other': '애완동물/기타',
        'international': '해외'
      };
      
      const mappedCategory = categoryMapping[category] || category;
      activeDiscounts = activeDiscounts.filter(discount => discount.category === mappedCategory);
    }
    
    // Sort based on sortBy parameter
    if (sortBy === 'popular') {
      activeDiscounts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sortBy === 'discount') {
      activeDiscounts.sort((a, b) => {
        const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
        const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
        return discountB - discountA;
      });
    } else {
      // Default: latest (newest first)
      activeDiscounts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    
    return activeDiscounts.map(discount => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      return {
        ...discount,
        title: discount.title,
        content: discount.description,
        originalPrice: discount.originalPrice,
        discountPrice: discount.discountPrice,
        user: {
          id: user?.id || 1,
          username: user?.username || "익명",
          profileImage: user?.profileImage || undefined
        }
      };
    });
  }

  async getUserUploads(userId: number): Promise<Discount[]> {
    return Array.from(this.discounts.values()).filter(discount => discount.userId === userId);
  }

  async getDiscountsByCategory(category: string, sortBy: string = 'latest'): Promise<(Discount & { distance: number })[]> {
    let filteredDiscounts = Array.from(this.discounts.values())
      .filter(discount => {
        // 프리미엄 회원의 상품은 카테고리 목록에서 제외
        const user = discount.userId ? this.users.get(discount.userId) : null;
        return user?.membershipType !== 'premium';
      });
    
    // 카테고리 이름 매핑
    const categoryMapping: { [key: string]: string } = {
      'electronics-furniture': '가전/가구',
      'fashion-beauty': '패션/뷰티', 
      'food-health': '식품/건강',
      'computer-games': '컴퓨터/게임',
      'travel-sports': '여행/스포츠',
      'kids': '키즈',
      'finance': '금융',
      'education': '교육',
      'pets-other': '애완동물/기타',
      'international': '해외'
    };
    
    if (category !== '전체') {
      const mappedCategory = categoryMapping[category] || category;
      filteredDiscounts = filteredDiscounts.filter(discount => discount.category === mappedCategory);
    }
    
    filteredDiscounts = filteredDiscounts.filter(discount => !discount.isDiscountEnded);
    
    switch (sortBy) {
      case 'popular':
        filteredDiscounts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
        break;
      case 'discount':
        filteredDiscounts.sort((a, b) => {
          const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
          const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
          return discountB - discountA;
        });
        break;
      default:
        filteredDiscounts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    
    return filteredDiscounts.map(discount => ({
      ...discount,
      distance: 2.5 // Mock distance for development
    }));
  }

  async getFeaturedDiscounts(): Promise<FeaturedDiscount[]> {
    return Array.from(this.featuredDiscounts.values());
  }

  async createFeaturedDiscount(insertFeaturedDiscount: InsertFeaturedDiscount): Promise<FeaturedDiscount> {
    const id = this.currentFeaturedDiscountId++;
    const featuredDiscount: FeaturedDiscount = { 
      ...insertFeaturedDiscount, 
      id, 
      active: true,
      createdAt: new Date() 
    };
    this.featuredDiscounts.set(id, featuredDiscount);
    return featuredDiscount;
  }

  async getSavedDiscounts(userId: number): Promise<Discount[]> {
    const userSavedDiscounts = Array.from(this.savedDiscounts.values())
      .filter(saved => saved.userId === userId);
    
    const discounts: Discount[] = [];
    for (const saved of userSavedDiscounts) {
      const discount = this.discounts.get(saved.discountId);
      if (discount) {
        discounts.push(discount);
      }
    }
    
    return discounts;
  }

  async saveDiscount(insertSavedDiscount: InsertSavedDiscount): Promise<SavedDiscount> {
    const id = this.currentSavedDiscountId++;
    const savedDiscount: SavedDiscount = { 
      ...insertSavedDiscount, 
      id, 
      createdAt: new Date() 
    };
    this.savedDiscounts.set(id, savedDiscount);
    
    // Increase user's total saved count
    const user = this.users.get(insertSavedDiscount.userId);
    if (user && user.totalSaved !== null) {
      user.totalSaved += 1;
      this.users.set(user.id, user);
    }
    
    return savedDiscount;
  }

  async unsaveDiscount(userId: number, discountId: number): Promise<void> {
    const savedDiscount = Array.from(this.savedDiscounts.values())
      .find(saved => saved.userId === userId && saved.discountId === discountId);
    
    if (savedDiscount) {
      this.savedDiscounts.delete(savedDiscount.id);
      
      // Decrease user's total saved count
      const user = this.users.get(userId);
      if (user && user.totalSaved !== null && user.totalSaved > 0) {
        user.totalSaved -= 1;
        this.users.set(user.id, user);
      }
    }
  }

  async getNotifications(userId: number): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const id = this.currentNotificationId++;
    const notification: Notification = { 
      ...insertNotification, 
      id, 
      relatedItemId: insertNotification.relatedItemId || null,
      isRead: false, 
      createdAt: new Date() 
    };
    this.notifications.set(id, notification);
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    const notification = this.notifications.get(id);
    if (notification) {
      notification.isRead = true;
      this.notifications.set(id, notification);
    }
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in kilometers
    return d;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  // Admin operations
  async getAllDiscountsForAdmin(): Promise<(Discount & { user?: { id: number, username: string, profileImage?: string }, position?: number, isActive?: boolean, category?: string, section?: string })[]> {
    return Array.from(this.discounts.values()).map(discount => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      
      // Determine section based on discount properties
      let section: string = 'community';
      if (user?.membershipType === 'premium') {
        section = 'premium';
      }
      if (discount.likes && discount.likes > 10) {
        section = 'hot';
      }
      
      return {
        ...discount,
        user: user ? {
          id: user.id,
          username: user.username,
          profileImage: user.profileImage || undefined
        } : undefined,
        position: 0,
        isActive: !discount.isDiscountEnded,
        category: discount.category,
        section
      };
    });
  }

  async updateDiscountAdmin(id: number, updates: Partial<Discount & { position?: number, isActive?: boolean, category?: string, section?: string }>): Promise<void> {
    const discount = this.discounts.get(id);
    if (!discount) return;

    // Update discount properties
    const updatedDiscount = { ...discount };
    
    if (updates.title !== undefined) updatedDiscount.title = updates.title;
    if (updates.storeName !== undefined) updatedDiscount.storeName = updates.storeName;
    if (updates.originalPrice !== undefined) updatedDiscount.originalPrice = updates.originalPrice;
    if (updates.discountPrice !== undefined) updatedDiscount.discountPrice = updates.discountPrice;
    if (updates.category !== undefined) updatedDiscount.category = updates.category;
    if (updates.isActive !== undefined) {
      updatedDiscount.isDiscountEnded = !updates.isActive;
      if (!updates.isActive) {
        updatedDiscount.discountEndedBy = 'admin';
        updatedDiscount.discountEndedAt = new Date().toISOString();
      }
    }

    this.discounts.set(id, updatedDiscount);
  }

  async deleteDiscountAdmin(id: number): Promise<void> {
    this.discounts.delete(id);
    
    // Also remove any saved references to this discount
    Array.from(this.savedDiscounts.entries()).forEach(([savedId, saved]) => {
      if (saved.discountId === id) {
        this.savedDiscounts.delete(savedId);
      }
    });
  }

  async getAdminStats(): Promise<{ totalProducts: number, activeProducts: number, totalUsers: number, totalViews: number }> {
    const allDiscounts = Array.from(this.discounts.values());
    const activeProducts = allDiscounts.filter(d => !d.isDiscountEnded).length;
    
    return {
      totalProducts: allDiscounts.length,
      activeProducts,
      totalUsers: this.users.size,
      totalViews: allDiscounts.reduce((sum, d) => sum + (d.likes || 0), 0)
    };
  }

  // Announcement operations
  async getAnnouncements(): Promise<Announcement[]> {
    return Array.from(this.announcements.values())
      .filter(announcement => announcement.isVisible)
      .sort((a, b) => {
        // Sort by priority first, then by creation date
        const priorityOrder = { important: 3, normal: 2, temporary: 1 };
        const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 2;
        const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 2;
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority;
        }
        
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  async createAnnouncement(insertAnnouncement: InsertAnnouncement): Promise<Announcement> {
    const announcement: Announcement = {
      id: this.currentAnnouncementId++,
      ...insertAnnouncement,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.announcements.set(announcement.id, announcement);
    return announcement;
  }

  async updateAnnouncement(id: number, updates: Partial<Announcement>): Promise<void> {
    const announcement = this.announcements.get(id);
    if (announcement) {
      const updatedAnnouncement = {
        ...announcement,
        ...updates,
        updatedAt: new Date()
      };
      this.announcements.set(id, updatedAnnouncement);
    }
  }

  async deleteAnnouncement(id: number): Promise<void> {
    this.announcements.delete(id);
  }

  // Banner operations
  async getBanners(): Promise<Banner[]> {
    return Array.from(this.banners.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getBannersByCategory(category: string): Promise<Banner[]> {
    return Array.from(this.banners.values())
      .filter(banner => banner.category === category && banner.isActive)
      .sort((a, b) => {
        const priorityOrder = { high: 3, normal: 2, low: 1 };
        const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 2;
        const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 2;
        return bPriority - aPriority;
      });
  }

  async createBanner(insertBanner: InsertBanner): Promise<Banner> {
    const banner: Banner = {
      id: this.currentBannerId++,
      ...insertBanner,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.banners.set(banner.id, banner);
    return banner;
  }

  async updateBanner(id: number, updates: Partial<Banner>): Promise<void> {
    const banner = this.banners.get(id);
    if (banner) {
      const updatedBanner = {
        ...banner,
        ...updates,
        updatedAt: new Date()
      };
      this.banners.set(id, updatedBanner);
    }
  }

  async deleteBanner(id: number): Promise<void> {
    this.banners.delete(id);
  }

  // Keyword alert operations
  async getKeywordAlerts(userId: number): Promise<KeywordAlert[]> {
    return Array.from(this.keywordAlerts.values()).filter(alert => alert.userId === userId);
  }

  async createKeywordAlert(insertKeywordAlert: InsertKeywordAlert): Promise<KeywordAlert> {
    const id = this.currentKeywordAlertId++;
    const keywordAlert: KeywordAlert = {
      id,
      userId: insertKeywordAlert.userId,
      keyword: insertKeywordAlert.keyword,
      isActive: true,
      createdAt: new Date()
    };
    this.keywordAlerts.set(id, keywordAlert);
    return keywordAlert;
  }

  async deleteKeywordAlert(id: number): Promise<void> {
    this.keywordAlerts.delete(id);
  }

  async toggleKeywordAlert(id: number, isActive: boolean): Promise<void> {
    const alert = this.keywordAlerts.get(id);
    if (alert) {
      alert.isActive = isActive;
      this.keywordAlerts.set(id, alert);
    }
  }

  async checkKeywordMatches(title: string, description: string): Promise<KeywordAlert[]> {
    const activeAlerts = Array.from(this.keywordAlerts.values()).filter(alert => alert.isActive);
    const content = `${title} ${description}`.toLowerCase();
    
    return activeAlerts.filter(alert => {
      const keyword = alert.keyword.toLowerCase();
      return content.includes(keyword);
    });
  }

  // Follow operations
  async followUser(followerId: number, followingId: number): Promise<Follow> {
    const id = this.currentFollowId++;
    const follow: Follow = {
      id,
      followerId,
      followingId,
      createdAt: new Date()
    };
    this.follows.set(id, follow);
    return follow;
  }

  async unfollowUser(followerId: number, followingId: number): Promise<void> {
    const followToDelete = Array.from(this.follows.values()).find(
      follow => follow.followerId === followerId && follow.followingId === followingId
    );
    if (followToDelete) {
      this.follows.delete(followToDelete.id);
    }
  }

  async isFollowing(followerId: number, followingId: number): Promise<boolean> {
    return Array.from(this.follows.values()).some(
      follow => follow.followerId === followerId && follow.followingId === followingId
    );
  }

  async getFollowers(userId: number): Promise<(Follow & { follower: User })[]> {
    const followers = Array.from(this.follows.values()).filter(
      follow => follow.followingId === userId
    );
    
    return followers.map(follow => {
      const follower = this.users.get(follow.followerId);
      return {
        ...follow,
        follower: follower!
      };
    }).filter(item => item.follower);
  }

  async getFollowing(userId: number): Promise<(Follow & { following: User })[]> {
    const following = Array.from(this.follows.values()).filter(
      follow => follow.followerId === userId
    );
    
    return following.map(follow => {
      const followingUser = this.users.get(follow.followingId);
      return {
        ...follow,
        following: followingUser!
      };
    }).filter(item => item.following);
  }

  async getFollowCounts(userId: number): Promise<{ followers: number; following: number }> {
    const followers = Array.from(this.follows.values()).filter(
      follow => follow.followingId === userId
    ).length;
    
    const following = Array.from(this.follows.values()).filter(
      follow => follow.followerId === userId
    ).length;
    
    return { followers, following };
  }

  // Search term operations - stub implementations
  async getSearchTerms(): Promise<SearchTerm[]> {
    return [];
  }

  async createSearchTerm(searchTerm: InsertSearchTerm): Promise<SearchTerm> {
    throw new Error("MemStorage does not support search terms");
  }

  async updateSearchTerm(id: number, updates: Partial<SearchTerm>): Promise<void> {
    throw new Error("MemStorage does not support search terms");
  }

  async deleteSearchTerm(id: number): Promise<void> {
    throw new Error("MemStorage does not support search terms");
  }

  async getPopularSearchTerms(limit: number): Promise<SearchTerm[]> {
    return [];
  }

  async incrementSearchCount(term: string): Promise<void> {
    // No-op in memory storage
  }

  // Support message operations - stub implementations
  async createSupportMessage(supportMessage: InsertSupportMessage): Promise<SupportMessage> {
    throw new Error("MemStorage does not support support messages");
  }

  async getSupportMessages(status?: string): Promise<SupportMessage[]> {
    return [];
  }

  async getSupportMessage(id: number): Promise<SupportMessage | undefined> {
    return undefined;
  }

  async updateSupportMessage(id: number, updates: Partial<SupportMessage>): Promise<void> {
    throw new Error("MemStorage does not support support messages");
  }

  // Missing user operations
  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async getAllUsersForAdmin(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async updateUserMembership(id: number, membershipType: string, membershipExpiry?: Date): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      this.users.set(id, {
        ...user,
        membershipType,
        membershipExpiry: membershipExpiry || null
      });
    }
  }
}

// Initialize storage with Firestore for product data
let storageInstance: IStorage;

const initializeStorage = async () => {
  try {
    const { FirestoreStorage } = await import('./firestore-storage');
    const { db } = await import('./firebase-config');
    
    // Check if Firebase is properly initialized
    if (db) {
      console.log('[Storage] Using Firestore storage for product data');
      return new FirestoreStorage();
    } else {
      console.log('[Storage] Firebase not available, using memory storage');
      return new MemStorage();
    }
  } catch (error) {
    console.log('[Storage] Error initializing Firestore, using memory storage:', error);
    return new MemStorage();
  }
};

// Initialize storage asynchronously
storageInstance = new MemStorage(); // Fallback
initializeStorage().then(storage => {
  storageInstance = storage;
  console.log('[Storage] Storage initialization complete');
});

export const storage = new Proxy({} as IStorage, {
  get(target, prop) {
    return (storageInstance as any)[prop];
  }
});

// Firestore integration available but requires setup
export async function initializeFirestoreStorage() {
  try {
    const { FirestoreStorage } = await import('./firestore-storage');
    const { isFirebaseEnabled } = await import('./firebase-config');
    
    if (isFirebaseEnabled && process.env.USE_FIRESTORE === 'true') {
      console.log('[Storage] Switching to Firestore storage');
      return new FirestoreStorage();
    }
    
    console.log('[Storage] Using memory storage');
    return new MemStorage();
  } catch (error) {
    console.log('[Storage] Firestore unavailable, using memory storage');
    return new MemStorage();
  }
}