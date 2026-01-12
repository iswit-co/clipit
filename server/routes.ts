import type { Express, Request, Response } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { z } from "zod";
import { insertDiscountSchema, insertStoreSchema, insertSavedDiscountSchema, insertKeywordAlertSchema, insertBannerSchema, insertSearchTermSchema, insertSupportMessageSchema, type SearchTerm, type InsertSearchTerm } from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { setupGoogleAuth } from "./google-auth";
// import { createPaypalOrder, capturePaypalOrder, loadPaypalDefault } from "./paypal";

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadDir = path.join(process.cwd(), "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('Invalid file type. Only JPEG, PNG and GIF are allowed.');
      error.name = 'INVALID_FILE_TYPE';
      return cb(error as any, false);
    }
    cb(null, true);
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Setup Google OAuth authentication
  setupGoogleAuth(app);

  // Admin middleware
  const isAdmin = (req: Request, res: Response, next: Function) => {
    // Check if user is authenticated as admin via session
    console.log('Admin middleware check:', {
      hasSession: !!req.session,
      isAdmin: req.session?.isAdmin,
      adminId: req.session?.adminId
    });
    
    const isAdminUser = req.session && req.session.isAdmin === true;
    if (!isAdminUser) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  };

  // Middleware to handle Zod validation errors
  const validateRequest = (schema: z.ZodSchema<any>) => {
    return (req: Request, res: Response, next: Function) => {
      try {
        schema.parse(req.body);
        next();
      } catch (error) {
        if (error instanceof ZodError) {
          const validationError = fromZodError(error);
          res.status(400).json({ 
            error: validationError.message 
          });
        } else {
          next(error);
        }
      }
    };
  };

  // Banner image upload endpoint
  app.post('/api/admin/upload-image', upload.single('image'), (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: '이미지 파일이 필요합니다.' });
      }
      
      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ imageUrl });
    } catch (error) {
      console.error('Error uploading image:', error);
      res.status(500).json({ error: '이미지 업로드에 실패했습니다.' });
    }
  });

  // Google Maps API key endpoint
  app.get('/api/config/google-maps-key', (req, res) => {
    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!googleMapsApiKey) {
      return res.status(500).json({ error: 'Google Maps API key not configured' });
    }
    res.json({ apiKey: googleMapsApiKey });
  });

  // Serve uploaded files
  app.use('/uploads', (req, res, next) => {
    const filePath = path.join(process.cwd(), 'uploads', req.path);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      next();
    }
  });

  // Registration endpoint
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, password, email } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: '사용자명과 비밀번호를 입력해주세요.' });
      }

      // Check if username already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: '이미 사용 중인 사용자명입니다.' });
      }

      // Hash password
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create new user
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        email: email || null
      });
      
      // Set session
      req.session.userId = user.id;
      req.session.username = user.username;
      
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          username: user.username,
          email: user.email,
          profileImage: user.profileImage 
        } 
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: '회원가입에 실패했습니다.' });
    }
  });

  // Debug endpoint
  app.get('/api/debug/user/:username', async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      console.log('Debug user lookup:', {
        found: !!user,
        hasPassword: !!user?.password,
        passwordLength: user?.password?.length,
        userData: user ? { ...user, password: '[REDACTED]' } : null
      });
      res.json({ 
        found: !!user, 
        hasPassword: !!user?.password,
        user: user ? { ...user, password: '[REDACTED]' } : null 
      });
    } catch (error) {
      console.error('Debug error:', error);
      res.status(500).json({ error: 'Debug failed' });
    }
  });

  // Login endpoint
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: '사용자명과 비밀번호를 입력해주세요.' });
      }

      // Find user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: '사용자명 또는 비밀번호가 잘못되었습니다.' });
      }

      // Verify password
      const bcrypt = await import('bcryptjs');
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: '사용자명 또는 비밀번호가 잘못되었습니다.' });
      }
      
      // Set session
      req.session.userId = user.id;
      req.session.username = user.username;
      
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          username: user.username,
          email: user.email,
          profileImage: user.profileImage 
        } 
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: '로그인에 실패했습니다.' });
    }
  });

  // Google authentication endpoint
  app.post('/api/auth/google', async (req, res) => {
    try {
      const { uid, email, displayName, photoURL } = req.body;
      
      if (!uid || !email) {
        return res.status(400).json({ error: 'Invalid Google user data' });
      }

      // Check if user exists by email
      let user = await storage.getUserByUsername(email);
      
      if (!user) {
        // Create new user with Google data
        user = await storage.createUser({
          username: displayName || email.split('@')[0],
          email: email,
          profileImage: photoURL || null,
          kakaoId: uid // Using kakaoId field for Google UID temporarily
        });
      } else {
        // Update existing user's profile image if available
        if (photoURL && user.profileImage !== photoURL) {
          await storage.updateUserProfileImage(user.id, photoURL);
          user.profileImage = photoURL;
        }
      }
      
      // Set session
      req.session.userId = user.id;
      req.session.isAdmin = [1, 4, 5].includes(user.id);
      
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          username: user.username,
          email: user.email,
          profileImage: user.profileImage,
          membershipType: user.membershipType || 'FREE'
        } 
      });
    } catch (error) {
      console.error('Google auth error:', error);
      res.status(500).json({ error: 'Google authentication failed' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    try {
      req.session.destroy((err) => {
        if (err) {
          console.error('Session destroy error:', err);
          return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ success: true, message: 'Logged out successfully' });
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Logout failed' });
    }
  });

  app.get('/api/auth/user', async (req, res) => {
    try {
      console.log('[Auth Check] Session userId:', req.session.userId);
      console.log('[Auth Check] Passport user:', req.user ? 'exists' : 'null');
      
      let userId = null;
      
      // Check session first (traditional login)
      if (req.session.userId) {
        userId = req.session.userId;
        console.log('[Auth] Using session userId:', userId);
      }
      // Check passport user (OAuth login)
      else if (req.user && (req.user as any).id) {
        userId = (req.user as any).id;
        console.log('[Auth] Using passport userId:', userId);
        // Sync session with passport user
        req.session.userId = userId;
        req.session.username = (req.user as any).username;
      }
      
      if (!userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const userProfile = await storage.getUserProfile(userId);
      if (!userProfile) {
        req.session.destroy(() => {});
        return res.status(404).json({ error: 'User not found' });
      }
      
      console.log('[Auth] Returning user profile for ID:', userId);
      res.json(userProfile);
    } catch (error) {
      console.error('Error fetching current user:', error);
      res.status(500).json({ error: 'Failed to fetch user' });
    }
  });

  // Admin login endpoint
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { id, password } = req.body;
      
      // Check admin credentials
      if (id === 'clipit' && password === '09020919') {
        // Set admin session
        req.session.isAdmin = true;
        req.session.adminId = id;
        
        res.json({ 
          success: true, 
          message: 'Admin login successful' 
        });
      } else {
        res.status(401).json({ 
          error: 'Invalid credentials' 
        });
      }
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ error: 'Admin login failed' });
    }
  });

  // Admin logout endpoint
  app.post('/api/admin/logout', async (req, res) => {
    try {
      req.session.isAdmin = false;
      req.session.adminId = null;
      
      res.json({ 
        success: true, 
        message: 'Admin logout successful' 
      });
    } catch (error) {
      console.error('Admin logout error:', error);
      res.status(500).json({ error: 'Admin logout failed' });
    }
  });

  // API Routes
  // Discounts endpoints
  app.get('/api/discounts/featured', async (req, res) => {
    try {
      const featuredDiscounts = await storage.getFeaturedDiscounts();
      res.json(featuredDiscounts);
    } catch (error) {
      console.error('Error fetching featured discounts:', error);
      res.status(500).json({ error: 'Failed to fetch featured discounts' });
    }
  });

  app.get('/api/discounts/category/:category', async (req, res) => {
    try {
      const { category } = req.params;
      const { sortBy = 'latest' } = req.query;
      
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const categoryDeals = await firestoreStorage.getDiscountsByCategory(category, sortBy as string);
      res.json(categoryDeals);
    } catch (error) {
      console.error('Error fetching category discounts from Firestore:', error);
      res.status(500).json({ error: 'Failed to fetch category discounts' });
    }
  });

  app.get('/api/discounts/hot', async (req, res) => {
    try {
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const hotDeals = await firestoreStorage.getHotDeals();
      res.json(hotDeals);
    } catch (error) {
      console.error('Error fetching hot deals from Firestore:', error);
      res.status(500).json({ error: 'Failed to fetch hot deals' });
    }
  });

  app.get('/api/discounts/premium', async (req, res) => {
    try {
      const { category, sortBy = 'latest', region, city } = req.query;
      
      // Properly decode Korean characters from URL parameters
      const decodedRegion = region ? decodeURIComponent(region as string) : undefined;
      const decodedCity = city ? decodeURIComponent(city as string) : undefined;
      
      console.log('Original region:', region, 'Decoded:', decodedRegion);
      console.log('Original city:', city, 'Decoded:', decodedCity);
      
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const premiumDeals = await firestoreStorage.getPremiumDeals(category as string, sortBy as string, decodedRegion, decodedCity);
      res.json(premiumDeals);
    } catch (error) {
      console.error('Error fetching premium deals from Firestore:', error);
      res.status(500).json({ error: 'Failed to fetch premium deals' });
    }
  });

  app.get('/api/discounts/search', async (req, res) => {
    try {
      const { q: query, sortBy = 'latest', category } = req.query;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Search query is required' });
      }

      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const searchResults = await firestoreStorage.searchDiscounts(
        query as string, 
        sortBy as string, 
        category as string
      );
      
      res.json(searchResults);
    } catch (error) {
      console.error('Error searching discounts from Firestore:', error);
      res.status(500).json({ error: 'Failed to search discounts' });
    }
  });

  app.get('/api/discounts/community', async (req, res) => {
    try {
      const { category, sortBy = 'latest', region, city } = req.query;
      
      // Properly decode Korean characters from URL parameters
      const decodedRegion = region ? decodeURIComponent(region as string) : undefined;
      const decodedCity = city ? decodeURIComponent(city as string) : undefined;
      
      console.log('Fetching user shared deals for category:', category, 'region:', decodedRegion, 'city:', decodedCity);
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const userDeals = await firestoreStorage.getUserSharedDeals(category as string, sortBy as string, decodedRegion, decodedCity);
      console.log('User deals result:', userDeals ? userDeals.length : 'null');
      res.json(userDeals || []);
    } catch (error) {
      console.error('Error fetching user shared deals from Firestore:', error);
      res.status(500).json({ error: 'Failed to fetch user shared deals' });
    }
  });

  // Get discounts by category with location filtering
  app.get('/api/discounts/category/:category', async (req, res) => {
    try {
      const { category } = req.params;
      const { sortBy = 'latest', region, city } = req.query;
      
      console.log('Fetching category deals for:', category, 'region:', region, 'city:', city);
      
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      
      const categoryDeals = await firestoreStorage.getDiscountsByCategory(category, sortBy as string);
      
      // Apply location filter if specified
      let filteredDeals = categoryDeals;
      if (region && region !== 'all') {
        filteredDeals = filteredDeals.filter(deal => (deal as any).region === region);
      }
      
      if (city && city !== 'all') {
        filteredDeals = filteredDeals.filter(deal => (deal as any).city === city);
      }
      
      console.log('Category deals result:', filteredDeals ? filteredDeals.length : 'null');
      res.json(filteredDeals || []);
    } catch (error) {
      console.error('Error fetching category deals from Firestore:', error);
      res.status(500).json({ error: 'Failed to fetch category deals' });
    }
  });

  // Get discounts by location with sorting options
  app.get('/api/discounts/nearby', async (req, res) => {
    try {
      const { lat, lng, radius = 10, sortBy = 'distance' } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ error: 'Latitude and longitude are required' });
      }
      
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      
      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      const radiusKm = parseFloat(radius as string);
      
      const nearbyDeals = await firestoreStorage.getDiscountsByLocation(latitude, longitude, radiusKm);
      
      // Apply sorting based on sortBy parameter
      let sortedDeals = [...nearbyDeals];
      switch (sortBy) {
        case 'popularity':
          sortedDeals.sort((a, b) => (b.likes || 0) - (a.likes || 0));
          break;
        case 'latest':
          sortedDeals.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case 'distance':
        default:
          sortedDeals.sort((a, b) => a.distance - b.distance);
          break;
      }
      
      res.json(sortedDeals);
    } catch (error) {
      console.error('Error fetching nearby deals:', error);
      res.status(500).json({ error: 'Failed to fetch nearby deals' });
    }
  });

  // Product search route - moved to different path to avoid conflicts
  app.get('/api/search/discounts', async (req, res) => {
    try {
      const query = req.query.q as string;
      
      if (!query || !query.trim()) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const searchTerm = query.trim().toLowerCase();
      
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      
      // Get all active discounts
      const allDeals = await firestoreStorage.getUserSharedDeals();
      const hotDeals = await firestoreStorage.getHotDeals();
      const premiumDeals = await firestoreStorage.getPremiumDeals();
      
      // Combine all deals and remove duplicates
      const allDiscounts = [...allDeals, ...hotDeals, ...premiumDeals];
      const uniqueDiscounts = allDiscounts.filter((deal, index, self) => 
        index === self.findIndex(d => d.id === deal.id)
      );
      
      // Filter discounts that match the search term
      const searchResults = uniqueDiscounts.filter(deal => 
        deal.title.toLowerCase().includes(searchTerm) ||
        deal.description.toLowerCase().includes(searchTerm) ||
        deal.storeName.toLowerCase().includes(searchTerm) ||
        deal.category.toLowerCase().includes(searchTerm)
      );
      
      console.log(`Search for "${query}" returned ${searchResults.length} results`);
      res.json(searchResults);
    } catch (error) {
      console.error('Error searching discounts:', error);
      res.status(500).json({ error: 'Failed to search discounts' });
    }
  });

  // Get discounts by category slug (for category pages)
  app.get('/api/discounts/category/:category', async (req, res) => {
    try {
      const category = req.params.category;
      const sortBy = req.query.sortBy as string || 'latest';
      
      // Use Firestore exclusively for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const discounts = await firestoreStorage.getDiscountsByCategory(category, sortBy);
      res.json(discounts);
    } catch (error) {
      console.error('Error fetching discounts by category:', error);
      res.status(500).json({ error: 'Failed to fetch discounts' });
    }
  });

  app.get('/api/discounts/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid discount ID' });
      }
      
      // Use Firestore directly for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const discount = await firestoreStorage.getDiscountWithUser(id);
      
      if (!discount) {
        return res.status(404).json({ error: 'Discount not found' });
      }
      
      res.json(discount);
    } catch (error) {
      console.error('Error fetching discount:', error);
      res.status(500).json({ error: 'Failed to fetch discount' });
    }
  });

  app.post('/api/discounts/:id/end', async (req, res) => {
    try {
      const { id } = req.params;
      const { endedBy = 'user' } = req.body;
      
      // Use Firestore directly for product data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      await firestoreStorage.endDiscount(parseInt(id), endedBy);
      res.json({ success: true, message: 'Discount ended successfully' });
    } catch (error) {
      console.error('Error ending discount:', error);
      res.status(500).json({ error: 'Failed to end discount' });
    }
  });

  app.post('/api/discounts', upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'additionalImage0', maxCount: 1 },
    { name: 'additionalImage1', maxCount: 1 }
  ]), async (req, res) => {
    try {
      console.log('=== UPLOAD REQUEST DEBUG ===');
      console.log('Content-Type:', req.headers['content-type']);
      console.log('req.body:', req.body);
      console.log('req.files:', req.files);
      
      const discountData = { ...req.body };
      
      // Handle missing required fields with defaults
      if (!discountData.title || discountData.title.trim() === '') {
        return res.status(400).json({ error: '제목을 입력해주세요.' });
      }
      
      if (!discountData.storeName || discountData.storeName.trim() === '') {
        return res.status(400).json({ error: '상점명을 입력해주세요.' });
      }
      
      if (!discountData.description || discountData.description.trim() === '') {
        return res.status(400).json({ error: '설명을 입력해주세요.' });
      }
      
      // Convert number strings to actual numbers with validation
      if (!discountData.originalPrice || isNaN(parseInt(discountData.originalPrice))) {
        return res.status(400).json({ error: '정가를 올바르게 입력해주세요.' });
      }
      discountData.originalPrice = parseInt(discountData.originalPrice);
      
      if (!discountData.discountPrice || isNaN(parseInt(discountData.discountPrice))) {
        return res.status(400).json({ error: '할인가를 올바르게 입력해주세요.' });
      }
      discountData.discountPrice = parseInt(discountData.discountPrice);
      
      if (!discountData.category || discountData.category.trim() === '') {
        return res.status(400).json({ error: '카테고리를 선택해주세요.' });
      }
      
      // Get user ID from session
      const userId = req.session.userId || discountData.userId || 3;
      
      // Check if user is premium and validate weekly ad limits
      const { FirestoreStorage: FirestoreStorageClass } = await import('./firestore-storage');
      const firestoreStorageInstance = new FirestoreStorageClass();
      
      const currentUser = await firestoreStorageInstance.getUser(userId);
      if (!currentUser) {
        return res.status(401).json({ error: '사용자 정보를 찾을 수 없습니다.' });
      }
      
      // Product classification is now based on user membership type only
      // Premium members can register any product, and their products go to Premium Special Zone
      // Free members can register any product, and their products go to Community section
      console.log(`Product registration - User ${userId} (${currentUser.membershipType}) registering: ${discountData.title}`);
      
      // Check weekly ad limits for premium users
      if (currentUser.membershipType === 'premium' || currentUser.membershipType === 'business') {
        const adLimitInfo = await firestoreStorageInstance.checkWeeklyAdLimit(userId);
        if (!adLimitInfo.canPost) {
          return res.status(429).json({ 
            error: `이번 주 광고 등록 한도(${adLimitInfo.limit}개)를 초과했습니다. 다음 주에 다시 시도해주세요.`,
            adsUsed: adLimitInfo.adsUsed,
            limit: adLimitInfo.limit
          });
        }
      }

      // Set default values for optional fields
      discountData.latitude = discountData.latitude ? parseFloat(discountData.latitude) : 37.5665;
      discountData.longitude = discountData.longitude ? parseFloat(discountData.longitude) : 126.9780;
      discountData.userId = userId;
      discountData.websiteUrl = discountData.websiteUrl || null;
      discountData.additionalImages = null;
      
      // Handle region and city fields
      discountData.region = discountData.region && discountData.region !== 'none' ? discountData.region : null;
      discountData.city = discountData.city && discountData.city !== 'none' ? discountData.city : null;
      
      // Handle address field (premium members only)
      discountData.address = discountData.address && discountData.address.trim() !== '' ? discountData.address.trim() : null;
      
      // Set user membership type for automatic categorization
      // Premium members' products go to Premium Special Zone
      // Free members' products go to Community section
      discountData.userMembershipType = currentUser.membershipType;
      
      // Handle sale period dates
      discountData.saleStartDate = discountData.saleStartDate || null;
      discountData.saleEndDate = discountData.saleEndDate || null;
      discountData.likes = 0;
      discountData.dislikes = 0;
      discountData.comments = 0;
      discountData.isDiscountEnded = false;
      discountData.discountEndedBy = null;
      discountData.discountEndedAt = null;
      
      // Handle main image and additional images
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      console.log('Upload request - files:', files ? Object.keys(files) : 'none');
      
      if (files && files['image'] && files['image'][0]) {
        discountData.imageUrl = `/uploads/${files['image'][0].filename}`;
        console.log('Main image uploaded:', discountData.imageUrl);
      } else if (discountData.imageUrl) {
        console.log('Using provided imageUrl:', discountData.imageUrl);
      } else {
        discountData.imageUrl = 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=500';
        console.log('Using default image for demo');
      }

      // Handle additional images for premium users
      const additionalImageUrls = [];
      if (files) {
        if (files['additionalImage0'] && files['additionalImage0'][0]) {
          additionalImageUrls.push(`/uploads/${files['additionalImage0'][0].filename}`);
          console.log('Additional image 0 uploaded:', additionalImageUrls[0]);
        }
        if (files['additionalImage1'] && files['additionalImage1'][0]) {
          additionalImageUrls.push(`/uploads/${files['additionalImage1'][0].filename}`);
          console.log('Additional image 1 uploaded:', additionalImageUrls[1]);
        }
      }
      
      // Set additional images if any were uploaded
      if (additionalImageUrls.length > 0) {
        discountData.additionalImages = JSON.stringify(additionalImageUrls);
        console.log('Additional images stored:', discountData.additionalImages);
      } else {
        discountData.additionalImages = null;
      }
      
      // Product classification is now based on user membership type, not product content
      // Premium members -> Premium Special Zone
      // Free members -> Community section
      console.log(`Product registration: User ${userId} (${currentUser.membershipType}) registering product: ${discountData.title}`);
      
      // Use Firestore exclusively for product data
      const newDiscount = await firestoreStorageInstance.createDiscount(discountData as any);
      
      console.log('Successfully created discount in Firestore:', newDiscount.id);
      
      // Increment weekly ads counter for premium users after successful creation
      if (currentUser.membershipType === 'premium' || currentUser.membershipType === 'business') {
        await firestoreStorageInstance.incrementWeeklyAds(userId);
      }
      
      // Check for keyword matches and send notifications
      const matchedAlerts = await storage.checkKeywordMatches(discountData.title, discountData.description);
      for (const alert of matchedAlerts) {
        await storage.createNotification({
          userId: alert.userId,
          type: 'keyword_alert',
          title: `키워드 알림: ${alert.keyword}`,
          message: `등록하신 키워드 "${alert.keyword}"와 일치하는 새로운 할인 상품이 등록되었습니다: ${discountData.title}`,
          relatedItemId: newDiscount.id
        });
      }
      
      res.status(201).json(newDiscount);
    } catch (error) {
      console.error('Error creating discount:', error);
      console.error('Error details:', error instanceof Error ? error.message : error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      res.status(500).json({ 
        error: 'Failed to create discount',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Delete discount endpoint (with ownership check)
  app.delete('/api/discounts/:id', async (req, res) => {
    try {
      const discountId = parseInt(req.params.id);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: 'Invalid discount ID' });
      }

      // Check if user is authenticated
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      // Get the discount to check ownership
      const discount = await storage.getDiscount(discountId);
      if (!discount) {
        return res.status(404).json({ error: 'Discount not found' });
      }

      // Check if user owns this discount (or is admin)
      if (discount.userId !== req.session.userId && !req.session.isAdmin) {
        return res.status(403).json({ error: '본인이 등록한 상품만 삭제할 수 있습니다.' });
      }

      // For now, we'll mark as deleted by setting isDiscountEnded
      await storage.endDiscount(discountId, 'deleted');
      res.json({ message: 'Discount deleted successfully' });
    } catch (error) {
      console.error('Error deleting discount:', error);
      res.status(500).json({ error: 'Failed to delete discount' });
    }
  });

  // Edit discount endpoint (with ownership check)
  app.patch('/api/discounts/:id', upload.single('image'), async (req, res) => {
    try {
      const discountId = parseInt(req.params.id);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: 'Invalid discount ID' });
      }

      // Check if user is authenticated
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      // Get the discount to check ownership
      const discount = await storage.getDiscount(discountId);
      if (!discount) {
        return res.status(404).json({ error: 'Discount not found' });
      }

      // Check if user owns this discount (or is admin)
      if (discount.userId !== req.session.userId && !req.session.isAdmin) {
        return res.status(403).json({ error: '본인이 등록한 상품만 수정할 수 있습니다.' });
      }

      // Prepare update data
      const updateData = { ...req.body };
      
      // Handle image update if provided
      if (req.file) {
        updateData.imageUrl = `/uploads/${req.file.filename}`;
      }

      // Convert numeric fields
      if (updateData.originalPrice) {
        updateData.originalPrice = parseFloat(updateData.originalPrice);
      }
      if (updateData.discountPrice) {
        updateData.discountPrice = parseFloat(updateData.discountPrice);
      }
      if (updateData.originalPrice && updateData.discountPrice) {
        updateData.discountPercentage = Math.round(((updateData.originalPrice - updateData.discountPrice) / updateData.originalPrice) * 100);
      }

      // Update the discount
      await storage.updateDiscountAdmin(discountId, updateData);
      res.json({ message: 'Product updated successfully' });
    } catch (error) {
      console.error('Error updating discount:', error);
      res.status(500).json({ error: 'Failed to update discount' });
    }
  });

  // End discount endpoint (with ownership check)
  app.patch('/api/discounts/:id/end', async (req, res) => {
    try {
      const discountId = parseInt(req.params.id);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: 'Invalid discount ID' });
      }

      // Check if user is authenticated
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      // Get the discount to check ownership
      const discount = await storage.getDiscount(discountId);
      if (!discount) {
        return res.status(404).json({ error: 'Discount not found' });
      }

      // Check if user owns this discount (or is admin)
      if (discount.userId !== req.session.userId && !req.session.isAdmin) {
        return res.status(403).json({ error: '본인이 등록한 상품만 종료할 수 있습니다.' });
      }

      await storage.endDiscount(discountId, 'ended by owner');
      res.json({ message: 'Discount ended successfully' });
    } catch (error) {
      console.error('Error ending discount:', error);
      res.status(500).json({ error: 'Failed to end discount' });
    }
  });

  // Stores endpoints
  app.get('/api/stores/new', async (req, res) => {
    try {
      const newStores = await storage.getNewStores();
      res.json(newStores);
    } catch (error) {
      console.error('Error fetching new stores:', error);
      res.status(500).json({ error: 'Failed to fetch new stores' });
    }
  });

  app.get('/api/stores/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid store ID' });
      }
      
      const store = await storage.getStore(id);
      if (!store) {
        return res.status(404).json({ error: 'Store not found' });
      }
      
      res.json(store);
    } catch (error) {
      console.error('Error fetching store:', error);
      res.status(500).json({ error: 'Failed to fetch store' });
    }
  });

  app.post('/api/stores', upload.single('image'), validateRequest(insertStoreSchema), async (req, res) => {
    try {
      const storeData = { ...req.body };
      
      // Convert number strings to actual numbers
      if (storeData.latitude) {
        storeData.latitude = parseFloat(storeData.latitude);
      }
      
      if (storeData.longitude) {
        storeData.longitude = parseFloat(storeData.longitude);
      }
      
      // Handle image
      if (req.file) {
        storeData.imageUrl = `/uploads/${req.file.filename}`;
      }
      
      // Create the store
      const newStore = await storage.createStore(storeData);
      res.status(201).json(newStore);
    } catch (error) {
      console.error('Error creating store:', error);
      res.status(500).json({ error: 'Failed to create store' });
    }
  });

  app.get('/api/stores/nearby', async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      const radius = parseFloat(req.query.radius as string) || 5; // Default radius: 5km
      
      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: 'Valid latitude and longitude are required' });
      }
      
      const nearbyStores = await storage.getStoresByLocation(lat, lng, radius);
      res.json(nearbyStores);
    } catch (error) {
      console.error('Error fetching nearby stores:', error);
      res.status(500).json({ error: 'Failed to fetch nearby stores' });
    }
  });

  // User endpoints
  app.get('/api/user/profile', async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // Use Firestore exclusively for user data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const userProfile = await firestoreStorage.getUserProfile(req.session.userId);
      
      if (!userProfile) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      console.log(`[Profile API] User ${req.session.userId} profile:`, {
        id: userProfile.id,
        username: userProfile.username,
        membershipType: userProfile.membershipType,
        membershipExpiry: userProfile.membershipExpiry
      });
      
      // Format the response to ensure membershipType is properly set
      const formattedProfile = {
        ...userProfile,
        membershipType: userProfile.membershipType || 'FREE'
      };
      
      res.json(formattedProfile);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ error: 'Failed to fetch user profile' });
    }
  });

  // Profile update endpoint
  app.patch('/api/user/profile', async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const { username, bio } = req.body;
      
      if (!username || !username.trim()) {
        return res.status(400).json({ error: '사용자명을 입력해주세요.' });
      }
      
      // Use Firestore exclusively for user data
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      
      await firestoreStorage.updateUserProfile(req.session.userId, { username: username.trim(), bio });
      const updatedUser = await firestoreStorage.getUserProfile(req.session.userId);
      
      // Update current session
      req.session.username = username.trim();
      
      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user profile:', error);
      res.status(500).json({ error: 'Failed to update user profile' });
    }
  });

  // Profile image upload endpoint
  app.post('/api/user/profile-image', upload.single('profileImage'), async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      await storage.updateUserProfileImage(req.session.userId, imageUrl);
      
      res.json({ 
        message: 'Profile image updated successfully',
        imageUrl: imageUrl
      });
    } catch (error) {
      console.error('Error uploading profile image:', error);
      res.status(500).json({ error: 'Failed to upload profile image' });
    }
  });

  // Get all products for Firebase export
  app.get('/api/admin/all-products', async (req, res) => {
    try {
      // Get all discounts from storage
      const hotDeals = await storage.getHotDeals();
      const premiumDeals = await storage.getPremiumDeals();
      const userDeals = await storage.getUserSharedDeals();
      
      // Combine all deals and remove duplicates
      const allDeals = [...hotDeals, ...premiumDeals, ...userDeals];
      const uniqueDeals = allDeals.filter((deal, index, self) => 
        index === self.findIndex(d => d.id === deal.id)
      );
      
      res.json({
        total: uniqueDeals.length,
        products: uniqueDeals
      });
    } catch (error) {
      console.error('Failed to get all products:', error);
      res.status(500).json({ error: 'Failed to get all products' });
    }
  });

  app.get('/api/user/uploads', async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const userUploads = await storage.getUserUploads(req.session.userId);
      res.json(userUploads);
    } catch (error) {
      console.error('Error fetching user uploads:', error);
      res.status(500).json({ error: 'Failed to fetch user uploads' });
    }
  });

  app.get('/api/user/saved', async (req, res) => {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const savedDiscounts = await storage.getSavedDiscounts(req.session.userId);
      res.json(savedDiscounts);
    } catch (error) {
      console.error('Error fetching saved discounts:', error);
      res.status(500).json({ error: 'Failed to fetch saved discounts' });
    }
  });

  app.post('/api/user/save-discount', async (req, res) => {
    try {
      // Check if user is authenticated
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const { discountId } = req.body;
      
      // Validate discountId
      if (!discountId || isNaN(parseInt(discountId))) {
        return res.status(400).json({ error: 'Valid discount ID is required' });
      }
      
      // Check if discount exists
      const discount = await storage.getDiscount(parseInt(discountId));
      if (!discount) {
        return res.status(404).json({ error: 'Discount not found' });
      }
      
      const savedDiscountData = {
        userId: req.session.userId,
        discountId: parseInt(discountId)
      };
      
      const savedDiscount = await storage.saveDiscount(savedDiscountData);
      res.status(201).json(savedDiscount);
    } catch (error) {
      console.error('Error saving discount:', error);
      res.status(500).json({ error: 'Failed to save discount' });
    }
  });

  app.delete('/api/user/unsave-discount/:discountId', async (req, res) => {
    try {
      // Check if user is authenticated
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      const discountId = parseInt(req.params.discountId);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: 'Invalid discount ID' });
      }
      
      console.log(`[Delete] User ${req.session.userId} deleting saved discount ${discountId}`);
      await storage.unsaveDiscount(req.session.userId, discountId);
      console.log(`[Delete] Successfully deleted saved discount ${discountId}`);
      res.status(204).send();
    } catch (error) {
      console.error('Error unsaving discount:', error);
      res.status(500).json({ error: 'Failed to unsave discount' });
    }
  });

  // Notifications endpoint
  app.get('/api/notifications', async (req, res) => {
    try {
      // For demo purposes, use user ID 1
      const userId = 1;
      const notifications = await storage.getNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ error: 'Failed to fetch notifications' });
    }
  });

  app.patch('/api/notifications/:id/read', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid notification ID' });
      }
      
      await storage.markNotificationAsRead(id);
      res.status(204).send();
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ error: 'Failed to mark notification as read' });
    }
  });

  // Keyword alerts endpoints
  app.get('/api/user/keyword-alerts', async (req, res) => {
    try {
      const userId = 1; // Mock user ID
      const keywordAlerts = await storage.getKeywordAlerts(userId);
      res.json(keywordAlerts);
    } catch (error) {
      console.error('Error fetching keyword alerts:', error);
      res.status(500).json({ error: 'Failed to fetch keyword alerts' });
    }
  });

  app.post('/api/user/keyword-alerts', async (req, res) => {
    try {
      const keywordData = { ...req.body, userId: 1 }; // Mock user ID
      const keywordAlert = await storage.createKeywordAlert(keywordData);
      res.status(201).json(keywordAlert);
    } catch (error) {
      console.error('Error creating keyword alert:', error);
      res.status(500).json({ error: 'Failed to create keyword alert' });
    }
  });

  app.delete('/api/user/keyword-alerts/:id', async (req, res) => {
    try {
      const alertId = parseInt(req.params.id);
      if (isNaN(alertId)) {
        return res.status(400).json({ error: 'Invalid alert ID' });
      }
      
      await storage.deleteKeywordAlert(alertId);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting keyword alert:', error);
      res.status(500).json({ error: 'Failed to delete keyword alert' });
    }
  });

  app.patch('/api/user/keyword-alerts/:id/toggle', async (req, res) => {
    try {
      const alertId = parseInt(req.params.id);
      const { isActive } = req.body;
      
      if (isNaN(alertId) || typeof isActive !== 'boolean') {
        return res.status(400).json({ error: 'Invalid parameters' });
      }
      
      await storage.toggleKeywordAlert(alertId, isActive);
      res.json({ message: 'Alert status updated' });
    } catch (error) {
      console.error('Error toggling keyword alert:', error);
      res.status(500).json({ error: 'Failed to toggle keyword alert' });
    }
  });

  // Admin endpoints
  app.get('/api/admin/stats', isAdmin, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      res.status(500).json({ error: 'Failed to fetch admin stats' });
    }
  });

  // Admin image upload endpoint for banners
  app.post('/api/admin/upload-image', isAdmin, upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No image file provided' });
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ imageUrl });
    } catch (error) {
      console.error('Error uploading admin image:', error);
      res.status(500).json({ error: 'Failed to upload image' });
    }
  });

  app.get('/api/admin/products', isAdmin, async (req, res) => {
    try {
      const products = await storage.getAllDiscountsForAdmin();
      res.json(products);
    } catch (error) {
      console.error('Error fetching admin products:', error);
      res.status(500).json({ error: 'Failed to fetch admin products' });
    }
  });

  // Admin product creation
  app.post('/api/admin/products', isAdmin, async (req, res) => {
    try {
      const {
        title,
        description,
        originalPrice,
        discountPrice,
        category,
        section,
        storeName,
        storeAddress,
        expiryDate,
        imageUrl,
        membershipType,
        images
      } = req.body;

      // Determine user ID based on membership type
      const userId = membershipType === 'PREMIUM' ? 4 : 1; // User 4 is premium, User 1 is free
      
      // Set section based on membership type if not specified
      let finalSection = section;
      if (membershipType === 'PREMIUM' && (!section || section === 'community')) {
        finalSection = 'premium';
      } else if (membershipType === 'FREE' && (!section || section === 'premium')) {
        finalSection = 'community';
      }

      const discountData = {
        title,
        description,
        originalPrice: parseInt(originalPrice),
        discountPrice: parseInt(discountPrice),
        category,
        section: finalSection,
        storeName,
        storeAddress: membershipType === 'PREMIUM' ? storeAddress : '', // Only premium can have address
        expiryDate: new Date(expiryDate),
        imageUrl: imageUrl || (images && images.length > 0 ? images[0] : ''),
        additionalImages: membershipType === 'PREMIUM' ? images || [] : [], // Only premium can have multiple images
        userId,
        membershipType,
        likes: 0,
        views: 0,
        isDiscountEnded: false,
        endedBy: null,
        endedAt: null,
        position: 0,
        isActive: true,
      };

      const discount = await storage.createDiscount(discountData);
      res.status(201).json(discount);
    } catch (error) {
      console.error('Error creating admin product:', error);
      res.status(500).json({ error: 'Failed to create product' });
    }
  });

  app.patch('/api/admin/products/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      
      await storage.updateDiscountAdmin(id, req.body);
      res.json({ message: 'Product updated successfully' });
    } catch (error) {
      console.error('Error updating admin product:', error);
      res.status(500).json({ error: 'Failed to update product' });
    }
  });

  app.delete('/api/admin/products/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      
      await storage.deleteDiscountAdmin(id);
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Error deleting admin product:', error);
      res.status(500).json({ error: 'Failed to delete product' });
    }
  });

  app.patch('/api/admin/products/:id/end-discount', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      
      const { endedBy } = req.body;
      await storage.endDiscount(id, endedBy || 'admin');
      res.json({ message: 'Discount ended successfully' });
    } catch (error) {
      console.error('Error ending discount:', error);
      res.status(500).json({ error: 'Failed to end discount' });
    }
  });

  // Announcement management routes
  app.get('/api/announcements', async (req, res) => {
    try {
      const announcements = await storage.getAnnouncements();
      res.json(announcements);
    } catch (error) {
      console.error('Error fetching announcements:', error);
      res.status(500).json({ error: 'Failed to fetch announcements' });
    }
  });

  app.post('/api/announcements', async (req, res) => {
    try {
      const announcement = await storage.createAnnouncement(req.body);
      res.status(201).json(announcement);
    } catch (error) {
      console.error('Error creating announcement:', error);
      res.status(500).json({ error: 'Failed to create announcement' });
    }
  });

  app.patch('/api/announcements/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid announcement ID' });
      }
      
      await storage.updateAnnouncement(id, req.body);
      res.status(200).json({ message: 'Announcement updated successfully' });
    } catch (error) {
      console.error('Error updating announcement:', error);
      res.status(500).json({ error: 'Failed to update announcement' });
    }
  });

  app.delete('/api/announcements/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid announcement ID' });
      }
      
      await storage.deleteAnnouncement(id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting announcement:', error);
      res.status(500).json({ error: 'Failed to delete announcement' });
    }
  });

  // PayPal payment routes (temporarily disabled)
  // Banner routes
  app.get('/api/banners', async (req, res) => {
    try {
      const banners = await storage.getBanners();
      // Filter only active banners for public API
      const activeBanners = banners.filter(banner => banner.isActive);
      res.json(activeBanners);
    } catch (error) {
      console.error('Error fetching banners:', error);
      res.status(500).json({ error: 'Failed to fetch banners' });
    }
  });

  // Admin route to get all banners (including inactive ones)
  app.get('/api/admin/banners', isAdmin, async (req, res) => {
    try {
      const banners = await storage.getBanners();
      res.json(banners);
    } catch (error) {
      console.error('Error fetching admin banners:', error);
      res.status(500).json({ error: 'Failed to fetch banners' });
    }
  });

  app.get('/api/banners/category/:category', async (req, res) => {
    try {
      const { category } = req.params;
      
      // Map English category slugs to Korean category names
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
      
      const koreanCategory = categoryMapping[category] || category;
      console.log(`[Banner API] Category mapping: ${category} -> ${koreanCategory}`);
      
      const banners = await storage.getBannersByCategory(koreanCategory);
      res.json(banners);
    } catch (error) {
      console.error('Error fetching banners by category:', error);
      res.status(500).json({ error: 'Failed to fetch banners' });
    }
  });

  app.post('/api/banners', validateRequest(insertBannerSchema), async (req, res) => {
    try {
      const banner = await storage.createBanner(req.body);
      res.status(201).json(banner);
    } catch (error) {
      console.error('Error creating banner:', error);
      res.status(500).json({ error: 'Failed to create banner' });
    }
  });

  app.put('/api/banners/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid banner ID' });
      }
      
      await storage.updateBanner(id, req.body);
      res.json({ message: 'Banner updated successfully' });
    } catch (error) {
      console.error('Error updating banner:', error);
      res.status(500).json({ error: 'Failed to update banner' });
    }
  });

  app.delete('/api/banners/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid banner ID' });
      }
      
      await storage.deleteBanner(id);
      res.json({ message: 'Banner deleted successfully' });
    } catch (error) {
      console.error('Error deleting banner:', error);
      res.status(500).json({ error: 'Failed to delete banner' });
    }
  });

  app.post('/api/admin/banners', isAdmin, async (req, res) => {
    try {
      // Convert date strings to Date objects before validation
      const bannerData = { ...req.body };
      if (bannerData.startDate && typeof bannerData.startDate === 'string') {
        bannerData.startDate = new Date(bannerData.startDate);
      }
      if (bannerData.endDate && typeof bannerData.endDate === 'string') {
        bannerData.endDate = new Date(bannerData.endDate);
      }

      // Validate the processed data
      const validatedData = insertBannerSchema.parse(bannerData);
      
      const banner = await storage.createBanner(validatedData);
      res.status(201).json(banner);
    } catch (error) {
      console.error('Error creating banner:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: 'Invalid banner data', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to create banner' });
    }
  });

  app.patch('/api/admin/banners/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid banner ID' });
      }
      
      await storage.updateBanner(id, req.body);
      res.json({ message: 'Banner updated successfully' });
    } catch (error) {
      console.error('Error updating banner:', error);
      res.status(500).json({ error: 'Failed to update banner' });
    }
  });

  app.delete('/api/admin/banners/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid banner ID' });
      }
      
      await storage.deleteBanner(id);
      res.json({ message: 'Banner deleted successfully' });
    } catch (error) {
      console.error('Error deleting banner:', error);
      res.status(500).json({ error: 'Failed to delete banner' });
    }
  });

  // Premium membership application routes
  app.post('/api/premium-applications', async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      const applicationData = {
        ...req.body,
        userId: userId
      };

      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const application = await firestoreStorage.createPremiumApplication(applicationData);
      
      res.status(201).json(application);
    } catch (error) {
      console.error('Error creating premium application:', error);
      res.status(500).json({ error: 'Failed to create premium application' });
    }
  });

  app.get('/api/admin/premium-applications', isAdmin, async (req, res) => {
    try {
      const { status } = req.query;
      
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const applications = await firestoreStorage.getPremiumApplications(status as string);
      
      res.json(applications);
    } catch (error) {
      console.error('Error fetching premium applications:', error);
      res.status(500).json({ error: 'Failed to fetch premium applications' });
    }
  });

  app.post('/api/admin/premium-applications/:id/approve', isAdmin, async (req, res) => {
    try {
      const applicationId = parseInt(req.params.id);
      if (isNaN(applicationId)) {
        return res.status(400).json({ error: 'Invalid application ID' });
      }

      const approvedBy = req.session.adminId || 'admin';
      
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      await firestoreStorage.approvePremiumApplication(applicationId, approvedBy);
      
      res.json({ message: 'Premium application approved successfully' });
    } catch (error) {
      console.error('Error approving premium application:', error);
      res.status(500).json({ error: 'Failed to approve premium application' });
    }
  });

  app.post('/api/admin/premium-applications/:id/reject', isAdmin, async (req, res) => {
    try {
      const applicationId = parseInt(req.params.id);
      if (isNaN(applicationId)) {
        return res.status(400).json({ error: 'Invalid application ID' });
      }

      const { rejectionReason } = req.body;
      if (!rejectionReason) {
        return res.status(400).json({ error: 'Rejection reason is required' });
      }
      
      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      await firestoreStorage.rejectPremiumApplication(applicationId, rejectionReason);
      
      res.json({ message: 'Premium application rejected successfully' });
    } catch (error) {
      console.error('Error rejecting premium application:', error);
      res.status(500).json({ error: 'Failed to reject premium application' });
    }
  });

  // Weekly ad limit checking route
  app.get('/api/user/weekly-ad-limit', async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      const { FirestoreStorage } = await import('./firestore-storage');
      const firestoreStorage = new FirestoreStorage();
      const adLimitInfo = await firestoreStorage.checkWeeklyAdLimit(userId);
      
      res.json(adLimitInfo);
    } catch (error) {
      console.error('Error checking weekly ad limit:', error);
      res.status(500).json({ error: 'Failed to check weekly ad limit' });
    }
  });

  // Admin settings save route
  app.post('/api/admin/settings', isAdmin, async (req, res) => {
    try {
      const settings = req.body;
      
      // Validate settings structure
      const settingsSchema = z.object({
        autoApproval: z.boolean(),
        pushNotifications: z.boolean(),
        locationServices: z.boolean(),
        maxUploadSize: z.number().min(1).max(100),
        autoExpireDays: z.number().min(1).max(365),
        dailyUploadLimit: z.number().min(1).max(100),
        forbiddenKeywords: z.string(),
        enableAnalytics: z.boolean(),
        enableCaching: z.boolean(),
        maintenanceMode: z.boolean()
      });

      const validatedSettings = settingsSchema.parse(settings);
      
      // For now, we'll just acknowledge the save since these are configuration settings
      // In a real implementation, these would be stored in a database or configuration service
      console.log('Admin settings saved:', validatedSettings);
      
      res.json({ 
        success: true, 
        message: 'Settings saved successfully',
        settings: validatedSettings
      });
    } catch (error) {
      console.error('Error saving admin settings:', error);
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  // Follow endpoints
  app.post('/api/users/:id/follow', async (req, res) => {
    try {
      const followingId = parseInt(req.params.id);
      const followerId = req.session.userId;

      if (!followerId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      if (isNaN(followingId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const follow = await storage.followUser(followerId, followingId);
      res.status(201).json(follow);
    } catch (error) {
      console.error('Error following user:', error);
      res.status(500).json({ error: error.message || 'Failed to follow user' });
    }
  });

  app.delete('/api/users/:id/follow', async (req, res) => {
    try {
      const followingId = parseInt(req.params.id);
      const followerId = req.session.userId;

      if (!followerId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      if (isNaN(followingId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      await storage.unfollowUser(followerId, followingId);
      res.status(204).send();
    } catch (error) {
      console.error('Error unfollowing user:', error);
      res.status(500).json({ error: 'Failed to unfollow user' });
    }
  });

  app.get('/api/users/:id/following-status', async (req, res) => {
    try {
      const followingId = parseInt(req.params.id);
      const followerId = req.session.userId;

      if (!followerId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      if (isNaN(followingId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const isFollowing = await storage.isFollowing(followerId, followingId);
      res.json({ isFollowing });
    } catch (error) {
      console.error('Error checking following status:', error);
      res.status(500).json({ error: 'Failed to check following status' });
    }
  });

  app.get('/api/users/:id/followers', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const followers = await storage.getFollowers(userId);
      res.json(followers);
    } catch (error) {
      console.error('Error fetching followers:', error);
      res.status(500).json({ error: 'Failed to fetch followers' });
    }
  });

  app.get('/api/users/:id/following', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const following = await storage.getFollowing(userId);
      res.json(following);
    } catch (error) {
      console.error('Error fetching following:', error);
      res.status(500).json({ error: 'Failed to fetch following' });
    }
  });

  app.get('/api/users/:id/follow-counts', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const counts = await storage.getFollowCounts(userId);
      res.json(counts);
    } catch (error) {
      console.error('Error fetching follow counts:', error);
      res.status(500).json({ error: 'Failed to fetch follow counts' });
    }
  });

  // Get user profile by ID
  app.get('/api/users/:id', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const user = await storage.getUserProfile(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ error: 'Failed to fetch user profile' });
    }
  });

  // Get user uploads by ID
  app.get('/api/user/:id/uploads', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const uploads = await storage.getUserUploads(userId);
      res.json(uploads);
    } catch (error) {
      console.error('Error fetching user uploads:', error);
      res.status(500).json({ error: 'Failed to fetch user uploads' });
    }
  });

  // Get user follow counts by ID
  app.get('/api/user/:id/follow-counts', async (req, res) => {
    try {
      const userId = parseInt(req.params.id);

      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      const counts = await storage.getFollowCounts(userId);
      res.json(counts);
    } catch (error) {
      console.error('Error fetching follow counts:', error);
      res.status(500).json({ error: 'Failed to fetch follow counts' });
    }
  });

  // Search Terms Management API
  app.get('/api/admin/search-terms', isAdmin, async (req, res) => {
    try {
      const searchTerms = await storage.getSearchTerms();
      res.json(searchTerms);
    } catch (error) {
      console.error('Error fetching search terms:', error);
      res.status(500).json({ error: 'Failed to fetch search terms' });
    }
  });

  app.post('/api/admin/search-terms', isAdmin, async (req, res) => {
    try {
      const { term, category, priority, isActive } = req.body;
      
      if (!term || !term.trim()) {
        return res.status(400).json({ error: '검색어를 입력해주세요.' });
      }

      const searchTerm = await storage.createSearchTerm({
        term: term.trim(),
        category: category || '전체',
        priority: priority || 2,
        isActive: isActive ?? true
      });

      res.status(201).json(searchTerm);
    } catch (error) {
      console.error('Error creating search term:', error);
      res.status(500).json({ error: 'Failed to create search term' });
    }
  });

  app.patch('/api/admin/search-terms/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid search term ID' });
      }

      const updates = req.body;
      await storage.updateSearchTerm(id, updates);
      res.json({ message: 'Search term updated successfully' });
    } catch (error) {
      console.error('Error updating search term:', error);
      res.status(500).json({ error: 'Failed to update search term' });
    }
  });

  app.delete('/api/admin/search-terms/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid search term ID' });
      }

      await storage.deleteSearchTerm(id);
      res.json({ message: 'Search term deleted successfully' });
    } catch (error) {
      console.error('Error deleting search term:', error);
      res.status(500).json({ error: 'Failed to delete search term' });
    }
  });

  app.get('/api/search-terms/popular', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const popularTerms = await storage.getPopularSearchTerms(limit);
      res.json(popularTerms);
    } catch (error) {
      console.error('Error fetching popular search terms:', error);
      res.status(500).json({ error: 'Failed to fetch popular search terms' });
    }
  });

  app.post('/api/search-terms/increment', async (req, res) => {
    try {
      const { term } = req.body;
      
      if (!term || !term.trim()) {
        return res.status(400).json({ error: 'Search term is required' });
      }

      await storage.incrementSearchCount(term.trim());
      res.json({ message: 'Search count incremented' });
    } catch (error) {
      console.error('Error incrementing search count:', error);
      res.status(500).json({ error: 'Failed to increment search count' });
    }
  });



  // Support message routes
  app.post('/api/support-messages', async (req, res) => {
    try {
      const messageData = insertSupportMessageSchema.parse(req.body);
      
      // Get user ID if authenticated (optional)
      let userId = null;
      if (req.session?.userId) {
        userId = req.session.userId;
      }

      const message = await storage.createSupportMessage({
        ...messageData,
        userId
      });

      res.json(message);
    } catch (error) {
      console.error('Error creating support message:', error);
      res.status(400).json({ error: 'Failed to create support message' });
    }
  });

  // Admin-only routes for support messages
  app.get('/api/admin/support-messages', isAdmin, async (req, res) => {
    try {
      const { status } = req.query;
      const messages = await storage.getSupportMessages(status as string);
      res.json(messages);
    } catch (error) {
      console.error('Error fetching support messages:', error);
      res.status(500).json({ error: 'Failed to fetch support messages' });
    }
  });

  app.get('/api/admin/support-messages/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const message = await storage.getSupportMessage(id);
      
      if (!message) {
        return res.status(404).json({ error: 'Support message not found' });
      }
      
      res.json(message);
    } catch (error) {
      console.error('Error fetching support message:', error);
      res.status(500).json({ error: 'Failed to fetch support message' });
    }
  });

  app.patch('/api/admin/support-messages/:id', isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      // Add admin info if responding
      if (updates.adminResponse && req.session?.adminId) {
        updates.adminId = req.session.adminId;
        updates.respondedAt = new Date();
        updates.status = 'resolved';
      }

      await storage.updateSupportMessage(id, updates);
      res.json({ message: 'Support message updated successfully' });
    } catch (error) {
      console.error('Error updating support message:', error);
      res.status(500).json({ error: 'Failed to update support message' });
    }
  });

  app.get("/paypal/setup", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });

  app.post("/paypal/order", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });

  app.post("/paypal/order/:orderID/capture", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });

  // Admin user management endpoints
  app.get("/api/admin/users", isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsersForAdmin();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "사용자 목록을 가져오는데 실패했습니다" });
    }
  });

  app.patch("/api/admin/users/:id/membership", isAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { membershipType, membershipExpiry } = req.body;
      
      console.log(`[API] Updating user ${userId} membership to ${membershipType}`, req.body);
      
      if (isNaN(userId)) {
        return res.status(400).json({ error: "유효하지 않은 사용자 ID입니다" });
      }
      
      // Validate membership type
      if (!['FREE', 'PREMIUM', 'BUSINESS'].includes(membershipType)) {
        return res.status(400).json({ error: "유효하지 않은 멤버십 타입입니다" });
      }
      
      // Validate and parse the expiry date
      let expiry: Date | undefined = undefined;
      if (membershipExpiry) {
        const parsedDate = new Date(membershipExpiry);
        // Check if the date is valid and not in the past (1970)
        if (!isNaN(parsedDate.getTime()) && parsedDate.getFullYear() > 1970) {
          expiry = parsedDate;
        } else {
          return res.status(400).json({ error: "유효하지 않은 만료일입니다" });
        }
      }
      
      await storage.updateUserMembership(userId, membershipType, expiry);
      
      res.json({ success: true, message: "멤버십이 성공적으로 업데이트되었습니다" });
    } catch (error) {
      console.error("Error updating user membership:", error);
      res.status(500).json({ error: `멤버십 업데이트에 실패했습니다: ${error instanceof Error ? error.message : String(error)}` });
    }
  });

  return httpServer;
}
