var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/firebase-config.ts
var firebase_config_exports = {};
__export(firebase_config_exports, {
  collections: () => collections,
  db: () => db,
  isFirebaseEnabled: () => isFirebaseEnabled
});
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
var initializeFirebase, isFirebaseEnabled, db, collections;
var init_firebase_config = __esm({
  "server/firebase-config.ts"() {
    "use strict";
    initializeFirebase = () => {
      const projectId = "clipit-be3f3";
      if (!process.env.FIREBASE_PRIVATE_KEY || !process.env.FIREBASE_CLIENT_EMAIL) {
        console.log("[Firebase] Using project ID only. For full Firestore access, add service account credentials.");
        return false;
      }
      if (getApps().length === 0) {
        try {
          const serviceAccount = {
            type: "service_account",
            project_id: process.env.FIREBASE_PROJECT_ID,
            private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
            private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
            client_email: process.env.FIREBASE_CLIENT_EMAIL,
            client_id: process.env.FIREBASE_CLIENT_ID,
            auth_uri: "https://accounts.google.com/o/oauth2/auth",
            token_uri: "https://oauth2.googleapis.com/token",
            auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
            client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL,
            universe_domain: "googleapis.com"
          };
          initializeApp({
            credential: cert(serviceAccount),
            databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}-default-rtdb.firebaseio.com`
          });
          console.log("[Firebase] Successfully initialized with project:", process.env.FIREBASE_PROJECT_ID);
          return true;
        } catch (error) {
          console.error("[Firebase] Initialization failed:", error);
          return false;
        }
      }
      return true;
    };
    isFirebaseEnabled = initializeFirebase();
    db = isFirebaseEnabled ? getFirestore() : null;
    collections = {
      users: "users",
      discounts: "Deals",
      stores: "stores",
      featuredDiscounts: "featuredDiscounts",
      savedDiscounts: "savedDiscounts",
      notifications: "notifications",
      announcements: "announcements",
      keywordAlerts: "keywordAlerts",
      comments: "comments"
    };
  }
});

// server/firestore-storage.ts
var firestore_storage_exports = {};
__export(firestore_storage_exports, {
  FirestoreStorage: () => FirestoreStorage
});
var convertTimestamp, FirestoreStorage;
var init_firestore_storage = __esm({
  "server/firestore-storage.ts"() {
    "use strict";
    init_firebase_config();
    convertTimestamp = (timestamp2) => {
      if (timestamp2 && timestamp2.toDate) {
        return timestamp2.toDate();
      }
      return timestamp2 instanceof Date ? timestamp2 : new Date(timestamp2);
    };
    FirestoreStorage = class {
      // User operations
      async getUser(id) {
        const doc = await db.collection(collections.users).doc(id.toString()).get();
        return doc.exists ? { id, ...doc.data() } : void 0;
      }
      async getUserByUsername(username) {
        const snapshot = await db.collection(collections.users).where("username", "==", username).limit(1).get();
        if (snapshot.empty) return void 0;
        const doc = snapshot.docs[0];
        return { id: parseInt(doc.id), ...doc.data() };
      }
      async createUser(userData) {
        const id = Date.now();
        const user = {
          id,
          kakaoId: userData.kakaoId || null,
          username: userData.username,
          email: userData.email || null,
          profileImage: userData.profileImage || null,
          membershipType: userData.membershipType || null,
          membershipExpiry: userData.membershipExpiry || null,
          totalUploads: userData.totalUploads || 0,
          totalLikes: userData.totalLikes || 0,
          totalSaved: userData.totalSaved || 0,
          points: userData.points || 0,
          createdAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.users).doc(id.toString()).set(user);
        return user;
      }
      async getUserProfile(id) {
        return this.getUser(id);
      }
      async updateUserProfile(id, updates) {
        await db.collection(collections.users).doc(id.toString()).update({
          ...updates,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      async updateUserProfileImage(id, imageUrl) {
        await db.collection(collections.users).doc(id.toString()).update({
          profileImage: imageUrl,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      // Store operations
      async getStore(id) {
        const doc = await db.collection(collections.stores).doc(id.toString()).get();
        return doc.exists ? { id, ...doc.data() } : void 0;
      }
      async createStore(storeData) {
        const id = Date.now();
        const store = {
          id,
          ...storeData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.stores).doc(id.toString()).set(store);
        return store;
      }
      async getNewStores() {
        const snapshot = await db.collection(collections.stores).orderBy("createdAt", "desc").limit(10).get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async getStoresByLocation(lat, lng, radius) {
        const snapshot = await db.collection(collections.stores).get();
        const stores2 = snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
        return stores2.map((store) => ({
          ...store,
          distance: this.calculateDistance(lat, lng, store.latitude, store.longitude)
        })).filter((store) => store.distance <= radius);
      }
      // Discount operations
      async getDiscount(id) {
        if (!db) return void 0;
        try {
          const numericSnapshot = await db.collection(collections.discounts).where("id", "==", id).limit(1).get();
          const stringSnapshot = await db.collection(collections.discounts).where("id", "==", id.toString()).limit(1).get();
          let snapshot = numericSnapshot.size > 0 ? numericSnapshot : stringSnapshot;
          if (snapshot.empty) {
            return void 0;
          }
          const doc = snapshot.docs[0];
          const data = doc.data();
          return {
            ...data,
            id: typeof data.id === "string" ? parseInt(data.id) : data.id
          };
        } catch (error) {
          console.error(`Error fetching discount ${id}:`, error);
          return void 0;
        }
      }
      async getDiscountWithUser(id) {
        const discount = await this.getDiscount(id);
        if (!discount) return void 0;
        let user = await this.getUser(discount.userId);
        if (!user) {
          console.log(`User ${discount.userId} not found, creating fallback user`);
          user = {
            id: discount.userId,
            username: `\uC0AC\uC6A9\uC790${discount.userId}`,
            kakaoId: null,
            email: null,
            profileImage: null,
            membershipType: "FREE",
            membershipExpiry: null,
            createdAt: /* @__PURE__ */ new Date(),
            updatedAt: /* @__PURE__ */ new Date()
          };
        }
        return { ...discount, user };
      }
      async createDiscount(discountData) {
        const id = Date.now();
        const discount = {
          id,
          ...discountData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.discounts).doc(id.toString()).set(discount);
        const matchingAlerts = await this.checkKeywordMatches(discount.title, discount.description);
        for (const alert of matchingAlerts) {
          if (alert.isActive) {
            await this.createNotification({
              userId: alert.userId,
              title: `\uD0A4\uC6CC\uB4DC \uC54C\uB9BC: ${alert.keyword}`,
              message: `"${discount.title}" \uD560\uC778 \uC815\uBCF4\uAC00 \uB4F1\uB85D\uB418\uC5C8\uC2B5\uB2C8\uB2E4.`,
              type: "keyword_match",
              data: { discountId: discount.id, keyword: alert.keyword },
              isRead: false
            });
          }
        }
        return discount;
      }
      async endDiscount(discountId, endedBy) {
        await db.collection(collections.discounts).doc(discountId.toString()).update({
          isDiscountEnded: true,
          discountEndedBy: endedBy,
          discountEndedAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      async getHotDeals() {
        try {
          const snapshot = await db.collection("Deals").orderBy("likes", "desc").limit(8).get();
          const deals = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: typeof data.id === "string" ? parseInt(data.id) : data.id || Date.now(),
              title: data.title || data.Title || "\uC81C\uBAA9 \uC5C6\uC74C",
              description: data.description || data.Description || "",
              originalPrice: data.originalPrice || data.OriginalPrice || 0,
              discountPrice: data.discountPrice || data.DiscountPrice || 0,
              discountPercentage: data.discountPercentage || 0,
              category: data.category || data.Category || "\uAE30\uD0C0",
              storeName: data.storeName || data.StoreName || "\uB9E4\uC7A5\uBA85 \uC5C6\uC74C",
              imageUrl: data.imageUrl || data.image || data.Image || "",
              latitude: data.latitude || 37.5665,
              longitude: data.longitude || 126.978,
              userId: data.userId || 1,
              likes: data.likes || 0,
              isDiscountEnded: data.isDiscountEnded || false,
              createdAt: convertTimestamp(data.createdAt) || /* @__PURE__ */ new Date(),
              updatedAt: convertTimestamp(data.updatedAt) || /* @__PURE__ */ new Date(),
              expiresAt: convertTimestamp(data.expiresAt) || /* @__PURE__ */ new Date()
            };
          });
          return deals.map((deal) => ({
            ...deal,
            distance: 2.5
          }));
        } catch (error) {
          console.error("[Firestore] Error fetching hot deals from Deals collection:", error);
          return [];
        }
      }
      async getPremiumDeals(category) {
        try {
          const snapshot = await db.collection("Deals").orderBy("likes", "desc").get();
          const allDeals = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: typeof data.id === "string" ? parseInt(data.id) : data.id || Date.now(),
              title: data.title || data.Title || "\uC81C\uBAA9 \uC5C6\uC74C",
              description: data.description || data.Description || "",
              originalPrice: data.originalPrice || data.OriginalPrice || 0,
              discountPrice: data.discountPrice || data.DiscountPrice || 0,
              discountPercentage: data.discountPercentage || 0,
              category: data.category || data.Category || "\uAE30\uD0C0",
              storeName: data.storeName || data.StoreName || "\uB9E4\uC7A5\uBA85 \uC5C6\uC74C",
              imageUrl: data.imageUrl || data.image || data.Image || "",
              latitude: data.latitude || 37.5665,
              longitude: data.longitude || 126.978,
              userId: data.userId || 1,
              membershipType: data.membershipType || "FREE",
              likes: data.likes || 0,
              isDiscountEnded: data.isDiscountEnded || false,
              createdAt: convertTimestamp(data.createdAt) || /* @__PURE__ */ new Date(),
              updatedAt: convertTimestamp(data.updatedAt) || /* @__PURE__ */ new Date(),
              expiresAt: convertTimestamp(data.expiresAt) || /* @__PURE__ */ new Date()
            };
          });
          const premiumDeals = allDeals.filter((deal) => deal.membershipType === "PREMIUM").slice(0, 8);
          return premiumDeals.map((deal) => ({
            ...deal,
            distance: 2.5
          }));
        } catch (error) {
          console.error("[Firestore] Error fetching premium deals from Deals collection:", error);
          return [];
        }
      }
      async getUserSharedDeals(category) {
        try {
          const snapshot = await db.collection("Deals").orderBy("likes", "desc").get();
          const allDeals = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: typeof data.id === "string" ? parseInt(data.id) : data.id || Date.now(),
              title: data.title || data.Title || "\uC81C\uBAA9 \uC5C6\uC74C",
              description: data.description || data.Description || "",
              originalPrice: data.originalPrice || data.OriginalPrice || 0,
              discountPrice: data.discountPrice || data.DiscountPrice || 0,
              discountPercentage: data.discountPercentage || 0,
              category: data.category || data.Category || "\uAE30\uD0C0",
              storeName: data.storeName || data.StoreName || "\uB9E4\uC7A5\uBA85 \uC5C6\uC74C",
              imageUrl: data.imageUrl || data.image || data.Image || "",
              latitude: data.latitude || 37.5665,
              longitude: data.longitude || 126.978,
              userId: data.userId || 1,
              membershipType: data.membershipType || "FREE",
              likes: data.likes || 0,
              isDiscountEnded: data.isDiscountEnded || false,
              createdAt: convertTimestamp(data.createdAt) || /* @__PURE__ */ new Date(),
              updatedAt: convertTimestamp(data.updatedAt) || /* @__PURE__ */ new Date(),
              expiresAt: convertTimestamp(data.expiresAt) || /* @__PURE__ */ new Date(),
              user: {
                id: data.userId || 1,
                username: data.username || "\uC775\uBA85\uC0AC\uC6A9\uC790",
                profileImage: data.userProfileImage || void 0
              }
            };
          });
          const freeUserDeals = allDeals.filter((deal) => deal.membershipType === "FREE").slice(0, 100);
          return freeUserDeals;
        } catch (error) {
          console.error("[Firestore] Error fetching user shared deals from Deals collection:", error);
          return [];
        }
      }
      async getUserUploads(userId) {
        const snapshot = await db.collection(collections.discounts).where("userId", "==", userId).orderBy("createdAt", "desc").get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async getDiscountsByCategory(category, sortBy = "latest") {
        try {
          let query = db.collection("Deals");
          const categoryMapping = {
            "electronics-furniture": "\uAC00\uC804/\uAC00\uAD6C",
            "fashion-beauty": "\uD328\uC158/\uBDF0\uD2F0",
            "food-health": "\uC2DD\uD488/\uAC74\uAC15",
            "computer-games": "\uCEF4\uD4E8\uD130/\uAC8C\uC784",
            "travel-sports": "\uC5EC\uD589/\uC2A4\uD3EC\uCE20",
            "kids": "\uD0A4\uC988",
            "finance": "\uAE08\uC735",
            "education": "\uAD50\uC721",
            "pets-other": "\uC560\uC644\uB3D9\uBB3C/\uAE30\uD0C0",
            "international": "\uD574\uC678"
          };
          if (category !== "\uC804\uCCB4") {
            const koreanCategory = categoryMapping[category] || category;
            query = query.where("category", "==", koreanCategory);
          }
          const snapshot = await query.orderBy("createdAt", "desc").limit(20).get();
          const deals = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: parseInt(doc.id) || Date.now(),
              title: data.title || data.Title || "\uC81C\uBAA9 \uC5C6\uC74C",
              description: data.description || data.Description || "",
              originalPrice: data.originalPrice || data.OriginalPrice || 0,
              discountPrice: data.discountPrice || data.DiscountPrice || 0,
              discountPercentage: data.discountPercentage || 0,
              category: data.category || data.Category || "\uAE30\uD0C0",
              storeName: data.storeName || data.StoreName || "\uB9E4\uC7A5\uBA85 \uC5C6\uC74C",
              location: data.location || { lat: 37.5665, lng: 126.978 },
              image: data.image || data.Image || "",
              userId: data.userId || 1,
              likes: data.likes || 0,
              isDiscountEnded: data.isDiscountEnded || false,
              createdAt: convertTimestamp(data.createdAt) || /* @__PURE__ */ new Date(),
              updatedAt: convertTimestamp(data.updatedAt) || /* @__PURE__ */ new Date()
            };
          });
          if (sortBy === "popular") {
            deals.sort((a, b) => (b.likes || 0) - (a.likes || 0));
          } else if (sortBy === "discount") {
            deals.sort((a, b) => {
              const discountA = (a.originalPrice - a.discountPrice) / a.originalPrice * 100;
              const discountB = (b.originalPrice - b.discountPrice) / b.originalPrice * 100;
              return discountB - discountA;
            });
          }
          return deals.map((deal) => ({
            ...deal,
            distance: 2.5
            // Mock distance for UI
          }));
        } catch (error) {
          console.error("[Firestore] Error fetching discounts by category from Deals collection:", error);
          return [];
        }
      }
      // Featured discount operations
      async getFeaturedDiscounts() {
        const snapshot = await db.collection(collections.featuredDiscounts).orderBy("createdAt", "desc").get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async createFeaturedDiscount(featuredDiscountData) {
        const id = Date.now();
        const featuredDiscount = {
          id,
          ...featuredDiscountData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.featuredDiscounts).doc(id.toString()).set(featuredDiscount);
        return featuredDiscount;
      }
      // Saved discount operations
      async getSavedDiscounts(userId) {
        const savedSnapshot = await db.collection(collections.savedDiscounts).where("userId", "==", userId).get();
        const discountIds = savedSnapshot.docs.map((doc) => doc.data().discountId);
        if (discountIds.length === 0) return [];
        const discounts2 = [];
        for (const discountId of discountIds) {
          const discount = await this.getDiscount(discountId);
          if (discount) discounts2.push(discount);
        }
        return discounts2;
      }
      async saveDiscount(savedDiscountData) {
        const id = Date.now();
        const savedDiscount = {
          id,
          ...savedDiscountData,
          createdAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.savedDiscounts).doc(id.toString()).set(savedDiscount);
        return savedDiscount;
      }
      async unsaveDiscount(userId, discountId) {
        const snapshot = await db.collection(collections.savedDiscounts).where("userId", "==", userId).where("discountId", "==", discountId).get();
        const batch = db.batch();
        snapshot.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
      }
      // Notification operations
      async getNotifications(userId) {
        const snapshot = await db.collection(collections.notifications).where("userId", "==", userId).orderBy("createdAt", "desc").get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async createNotification(notificationData) {
        const id = Date.now();
        const notification = {
          id,
          ...notificationData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.notifications).doc(id.toString()).set(notification);
        return notification;
      }
      async markNotificationAsRead(id) {
        await db.collection(collections.notifications).doc(id.toString()).update({
          isRead: true,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      // Keyword alert operations
      async getKeywordAlerts(userId) {
        const snapshot = await db.collection(collections.keywordAlerts).where("userId", "==", userId).get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async createKeywordAlert(keywordAlertData) {
        const id = Date.now();
        const keywordAlert = {
          id,
          ...keywordAlertData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.keywordAlerts).doc(id.toString()).set(keywordAlert);
        return keywordAlert;
      }
      async deleteKeywordAlert(id) {
        await db.collection(collections.keywordAlerts).doc(id.toString()).delete();
      }
      async toggleKeywordAlert(id, isActive) {
        await db.collection(collections.keywordAlerts).doc(id.toString()).update({
          isActive,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      async checkKeywordMatches(title, description) {
        const snapshot = await db.collection(collections.keywordAlerts).get();
        const alerts = snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
        const text2 = `${title} ${description}`.toLowerCase();
        return alerts.filter(
          (alert) => text2.includes(alert.keyword.toLowerCase())
        );
      }
      // Admin operations
      async getAllDiscountsForAdmin() {
        const snapshot = await db.collection(collections.discounts).orderBy("createdAt", "desc").get();
        const discounts2 = snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
        const result = [];
        for (const discount of discounts2) {
          const user = await this.getUser(discount.userId);
          result.push({
            ...discount,
            user: user ? {
              id: user.id,
              username: user.username,
              profileImage: user.profileImage
            } : void 0,
            isActive: !discount.isDiscountEnded
          });
        }
        return result;
      }
      async updateDiscountAdmin(id, updates) {
        const { position, isActive, section, ...discountUpdates } = updates;
        await db.collection(collections.discounts).doc(id.toString()).update({
          ...discountUpdates,
          isDiscountEnded: isActive === false,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      async deleteDiscountAdmin(id) {
        await db.collection(collections.discounts).doc(id.toString()).delete();
      }
      async getAdminStats() {
        const [discountsSnapshot, usersSnapshot] = await Promise.all([
          db.collection(collections.discounts).get(),
          db.collection(collections.users).get()
        ]);
        const totalProducts = discountsSnapshot.size;
        const activeProducts = discountsSnapshot.docs.filter(
          (doc) => !doc.data().isDiscountEnded
        ).length;
        return {
          totalProducts,
          activeProducts,
          totalUsers: usersSnapshot.size,
          totalViews: Math.floor(Math.random() * 1e4)
          // Mock data
        };
      }
      // Announcement operations
      async getAnnouncements() {
        const snapshot = await db.collection(collections.announcements).orderBy("createdAt", "desc").get();
        return snapshot.docs.map((doc) => ({
          id: parseInt(doc.id),
          ...doc.data()
        }));
      }
      async createAnnouncement(announcementData) {
        const id = Date.now();
        const announcement = {
          id,
          ...announcementData,
          createdAt: /* @__PURE__ */ new Date(),
          updatedAt: /* @__PURE__ */ new Date()
        };
        await db.collection(collections.announcements).doc(id.toString()).set(announcement);
        return announcement;
      }
      async updateAnnouncement(id, updates) {
        await db.collection(collections.announcements).doc(id.toString()).update({
          ...updates,
          updatedAt: /* @__PURE__ */ new Date()
        });
      }
      async deleteAnnouncement(id) {
        await db.collection(collections.announcements).doc(id.toString()).delete();
      }
      // Utility methods
      calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = this.deg2rad(lat2 - lat1);
        const dLon = this.deg2rad(lon2 - lon1);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      }
      deg2rad(deg) {
        return deg * (Math.PI / 180);
      }
    };
  }
});

// server/index.ts
import express2 from "express";
import session from "express-session";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
var MemStorage = class {
  users;
  stores;
  discounts;
  featuredDiscounts;
  savedDiscounts;
  notifications;
  announcements;
  keywordAlerts;
  currentUserId;
  currentStoreId;
  currentDiscountId;
  currentFeaturedDiscountId;
  currentSavedDiscountId;
  currentNotificationId;
  currentAnnouncementId;
  currentKeywordAlertId;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.stores = /* @__PURE__ */ new Map();
    this.discounts = /* @__PURE__ */ new Map();
    this.featuredDiscounts = /* @__PURE__ */ new Map();
    this.savedDiscounts = /* @__PURE__ */ new Map();
    this.notifications = /* @__PURE__ */ new Map();
    this.announcements = /* @__PURE__ */ new Map();
    this.keywordAlerts = /* @__PURE__ */ new Map();
    this.currentUserId = 1;
    this.currentStoreId = 1;
    this.currentDiscountId = 1;
    this.currentFeaturedDiscountId = 1;
    this.currentSavedDiscountId = 1;
    this.currentNotificationId = 1;
    this.currentAnnouncementId = 1;
    this.currentKeywordAlertId = 1;
    this.initializeData();
  }
  // Initialize with basic data for development
  initializeData() {
    const user1 = {
      id: 1,
      username: "\uD560\uC778\uC655123",
      kakaoId: null,
      email: null,
      profileImage: "https://api.dicebear.com/7.x/adventurer/svg?seed=user1",
      membershipType: "premium",
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.users.set(1, user1);
    const user2 = {
      id: 2,
      username: "\uC1FC\uD551\uB9C8\uB2C8\uC544",
      kakaoId: null,
      email: null,
      profileImage: "https://api.dicebear.com/7.x/adventurer/svg?seed=user2",
      membershipType: "premium",
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.users.set(2, user2);
    const user3 = {
      id: 3,
      username: "\uC77C\uBC18\uC0AC\uC6A9\uC790",
      kakaoId: null,
      email: null,
      profileImage: null,
      membershipType: null,
      membershipExpiry: null,
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      points: 0,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.users.set(3, user3);
    this.currentUserId = 4;
    const sampleDiscounts = [
      // 가전/가구
      {
        title: "\uC544\uC774\uD328\uB4DC \uD504\uB85C 11\uC778\uCE58",
        storeName: "\uC560\uD50C\uC2A4\uD1A0\uC5B4 \uAC15\uB0A8",
        description: "\uC544\uC774\uD328\uB4DC \uD504\uB85C M2 \uBAA8\uB378 40% \uD560\uC778 \uD589\uC0AC",
        imageUrl: "https://images.unsplash.com/photo-1585790050230-5dd28404ccb9",
        originalPrice: 135e4,
        discountPrice: 81e4,
        category: "\uAC00\uC804/\uAC00\uAD6C"
      },
      {
        title: "LG \uC62C\uB808\uB4DC TV 65\uC778\uCE58",
        storeName: "\uD558\uC774\uB9C8\uD2B8 \uD64D\uB300\uC810",
        description: "LG \uC62C\uB808\uB4DC C3 65\uC778\uCE58 25% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1",
        originalPrice: 28e5,
        discountPrice: 21e5,
        category: "\uAC00\uC804/\uAC00\uAD6C"
      },
      {
        title: "\uC5D0\uB974\uACE0 \uC624\uD53C\uC2A4 \uCCB4\uC5B4",
        storeName: "\uD55C\uC0D8 \uAC00\uAD6C\uB9E4\uC7A5",
        description: "\uC778\uCCB4\uACF5\uD559 \uC624\uD53C\uC2A4 \uCCB4\uC5B4 30% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7",
        originalPrice: 85e4,
        discountPrice: 595e3,
        category: "\uAC00\uC804/\uAC00\uAD6C"
      },
      // 패션/미용
      {
        title: "\uB098\uC774\uD0A4 \uC5D0\uC5B4\uD3EC\uC2A4 1",
        storeName: "\uB098\uC774\uD0A4 \uBA85\uB3D9\uC810",
        description: "\uB098\uC774\uD0A4 \uC5D0\uC5B4\uD3EC\uC2A4 1 \uD654\uC774\uD2B8 50% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
        originalPrice: 129e3,
        discountPrice: 64500,
        category: "\uD328\uC158/\uBBF8\uC6A9"
      },
      {
        title: "\uC5D0\uC2A4\uD2F0\uB85C\uB354 \uD30C\uC6B4\uB370\uC774\uC158",
        storeName: "\uC62C\uB9AC\uBE0C\uC601 \uD64D\uB300\uC810",
        description: "\uC5D0\uC2A4\uD2F0\uB85C\uB354 \uB354\uBE14\uC6E8\uC5B4 \uD30C\uC6B4\uB370\uC774\uC158 30% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1586495777744-4413f21062fa",
        originalPrice: 55e3,
        discountPrice: 38500,
        category: "\uD328\uC158/\uBBF8\uC6A9"
      },
      {
        title: "\uC720\uB2C8\uD074\uB85C \uC6B8 \uCF54\uD2B8",
        storeName: "\uC720\uB2C8\uD074\uB85C \uAC15\uB0A8\uC810",
        description: "\uC720\uB2C8\uD074\uB85C \uD504\uB9AC\uBBF8\uC5C4 \uC6B8 \uCF54\uD2B8 40% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3",
        originalPrice: 129e3,
        discountPrice: 77400,
        category: "\uD328\uC158/\uBBF8\uC6A9"
      },
      // 식품/건강
      {
        title: "\uD55C\uC6B0 \uB4F1\uC2EC 1kg",
        storeName: "\uB86F\uB370\uB9C8\uD2B8 \uC11C\uC6B8\uC5ED\uC810",
        description: "\uD55C\uC6B0 \uB4F1\uC2EC 1\uB4F1\uAE09 50% \uD560\uC778 \uD2B9\uAC00",
        imageUrl: "https://images.unsplash.com/photo-1603048297172-c92544798d5a",
        originalPrice: 12e4,
        discountPrice: 6e4,
        category: "\uC2DD\uD488/\uAC74\uAC15"
      },
      {
        title: "\uD504\uB85C\uD2F4 \uBCF4\uCDA9\uC81C 5kg",
        storeName: "GNC \uAC15\uB0A8\uC810",
        description: "\uC6E8\uC774 \uD504\uB85C\uD2F4 5kg \uB300\uC6A9\uB7C9 30% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1593095948071-474c5cc2989d",
        originalPrice: 15e4,
        discountPrice: 105e3,
        category: "\uC2DD\uD488/\uAC74\uAC15"
      },
      {
        title: "\uC720\uAE30\uB18D \uACFC\uC77C \uC138\uD2B8",
        storeName: "\uC774\uB9C8\uD2B8 \uC6A9\uC0B0\uC810",
        description: "\uC720\uAE30\uB18D \uC0AC\uACFC, \uBC30, \uD3EC\uB3C4 \uC138\uD2B8 40% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1619566636858-adf3ef46400b",
        originalPrice: 35e3,
        discountPrice: 21e3,
        category: "\uC2DD\uD488/\uAC74\uAC15"
      },
      // 컴퓨터/게임
      {
        title: "MacBook Pro 14\uC778\uCE58",
        storeName: "\uC560\uD50C\uC2A4\uD1A0\uC5B4 \uD64D\uB300",
        description: "MacBook Pro M3 \uBAA8\uB378 15% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8",
        originalPrice: 269e4,
        discountPrice: 2286500,
        category: "\uCEF4\uD4E8\uD130/\uAC8C\uC784"
      },
      {
        title: "PlayStation 5",
        storeName: "\uAC8C\uC784\uBA54\uCE74 \uC6A9\uC0B0\uC810",
        description: "PlayStation 5 \uCF58\uC194 20% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db",
        originalPrice: 698e3,
        discountPrice: 558400,
        category: "\uCEF4\uD4E8\uD130/\uAC8C\uC784"
      },
      {
        title: "\uB85C\uC9C0\uD14D MX \uB9C8\uC2A4\uD130 3",
        storeName: "\uCEF4\uD4E8\uC874 \uAC15\uB0A8\uC810",
        description: "\uB85C\uC9C0\uD14D \uBB34\uC120 \uB9C8\uC6B0\uC2A4 25% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46",
        originalPrice: 139e3,
        discountPrice: 104250,
        category: "\uCEF4\uD4E8\uD130/\uAC8C\uC784"
      },
      // 여행/스포츠
      {
        title: "\uC81C\uC8FC\uB3C4 3\uBC154\uC77C \uD328\uD0A4\uC9C0",
        storeName: "\uD558\uB098\uD22C\uC5B4",
        description: "\uC81C\uC8FC\uB3C4 \uB9AC\uC870\uD2B8 \uC219\uBC15 \uD3EC\uD568 30% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1516690561799-46d8f74f9abf",
        originalPrice: 45e4,
        discountPrice: 315e3,
        category: "\uC5EC\uD589/\uC2A4\uD3EC\uCE20"
      },
      {
        title: "\uC544\uB514\uB2E4\uC2A4 \uB7F0\uB2DD\uD654",
        storeName: "\uC544\uB514\uB2E4\uC2A4 \uD64D\uB300\uC810",
        description: "\uC544\uB514\uB2E4\uC2A4 \uC6B8\uD2B8\uB77C\uBD80\uC2A4\uD2B8 35% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519",
        originalPrice: 22e4,
        discountPrice: 143e3,
        category: "\uC5EC\uD589/\uC2A4\uD3EC\uCE20"
      },
      {
        title: "\uC694\uAC00\uB9E4\uD2B8 \uD504\uB9AC\uBBF8\uC5C4",
        storeName: "\uC2A4\uD3EC\uCE20\uBAAC\uC2A4\uD130",
        description: "\uC694\uAC00\uB9E4\uD2B8 \uACE0\uAE09\uD615 45% \uD560\uC778",
        imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b",
        originalPrice: 89e3,
        discountPrice: 49e3,
        category: "\uC5EC\uD589/\uC2A4\uD3EC\uCE20"
      }
    ];
    sampleDiscounts.forEach((discountData, index) => {
      const discount = {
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
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1e3),
        userId: index % 3 + 1,
        // 이제 일반 회원(ID 3)도 포함
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1e3)
      };
      this.discounts.set(index + 1, discount);
    });
    this.currentDiscountId = sampleDiscounts.length + 1;
    const sampleAnnouncements = [
      {
        title: "\uD504\uB9AC\uBBF8\uC5C4 \uBA64\uBC84\uC2ED \uCD9C\uC2DC \uC548\uB0B4",
        content: "CLIPIT \uD504\uB9AC\uBBF8\uC5C4 \uBA64\uBC84\uC2ED\uC774 \uCD9C\uC2DC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB354 \uB9CE\uC740 \uD61C\uD0DD\uC744 \uB204\uB824\uBCF4\uC138\uC694!",
        priority: "important",
        isVisible: true
      },
      {
        title: "\uC2DC\uC2A4\uD15C \uC810\uAC80 \uC548\uB0B4",
        content: "2024\uB144 6\uC6D4 10\uC77C \uC0C8\uBCBD 2\uC2DC-4\uC2DC \uC2DC\uC2A4\uD15C \uC810\uAC80\uC774 \uC608\uC815\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.",
        priority: "normal",
        isVisible: true
      }
    ];
    sampleAnnouncements.forEach((announcementData, index) => {
      const announcement = {
        id: index + 1,
        title: announcementData.title,
        content: announcementData.content,
        priority: announcementData.priority,
        isVisible: announcementData.isVisible,
        createdAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1e3),
        updatedAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1e3)
      };
      this.announcements.set(index + 1, announcement);
    });
    this.currentAnnouncementId = sampleAnnouncements.length + 1;
  }
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = this.currentUserId++;
    const user = {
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
      createdAt: /* @__PURE__ */ new Date()
    };
    this.users.set(id, user);
    return user;
  }
  async getUserProfile(id) {
    return this.getUser(id);
  }
  async updateUserProfile(id, updates) {
    const user = this.users.get(id);
    if (user) {
      if (updates.username) user.username = updates.username;
      this.users.set(id, user);
    }
  }
  async updateUserProfileImage(id, imageUrl) {
    const user = this.users.get(id);
    if (user) {
      user.profileImage = imageUrl;
      this.users.set(id, user);
    }
  }
  async getStore(id) {
    return this.stores.get(id);
  }
  async createStore(insertStore) {
    const id = this.currentStoreId++;
    const store = {
      ...insertStore,
      id,
      openingEvent: insertStore.openingEvent || null,
      isNew: true,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.stores.set(id, store);
    return store;
  }
  async getNewStores() {
    const nearbyDeals = [
      {
        id: 101,
        name: "\u{1F525} \uAC15\uB0A8 CGV \uD31D\uCF58 \uC138\uD2B8 50% \uD560\uC778!",
        description: "CGV \uAC15\uB0A8\uC810\uC5D0\uC11C \uD31D\uCF58+\uC74C\uB8CC \uC138\uD2B8\uAC00 \uBB34\uB824 50% \uD560\uC778! \uC624\uB298 \uD558\uB8E8\uB9CC \uD2B9\uAC00\uB85C \uC9C4\uD589\uB429\uB2C8\uB2E4 \u{1F37F}",
        imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400",
        latitude: 37.4979,
        longitude: 127.0276,
        distance: 0.8,
        address: "\uC11C\uC6B8\uC2DC \uAC15\uB0A8\uAD6C \uD14C\uD5E4\uB780\uB85C 123",
        openingEvent: "\uD31D\uCF58+\uC74C\uB8CC \uC138\uD2B8 \uD2B9\uAC00",
        isNew: true,
        createdAt: /* @__PURE__ */ new Date()
      },
      {
        id: 102,
        name: "\u2728 \uC2E0\uB17C\uD604\uC5ED \uCE74\uD398 \uC544\uBA54\uB9AC\uCE74\uB178 1+1",
        description: "\uC2E0\uB17C\uD604\uC5ED \uBC14\uB85C \uC55E \uAC10\uC131\uCE74\uD398\uC5D0\uC11C \uC544\uBA54\uB9AC\uCE74\uB178 \uC8FC\uBB38\uC2DC \uD55C \uC794 \uB354! \uBD84\uC704\uAE30 \uC88B\uC740 \uACF3\uC774\uC5D0\uC694 \u2615",
        imageUrl: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=400",
        latitude: 37.504,
        longitude: 127.0244,
        distance: 1.2,
        address: "\uC11C\uC6B8\uC2DC \uAC15\uB0A8\uAD6C \uB17C\uD604\uB85C 456",
        openingEvent: "\uC544\uBA54\uB9AC\uCE74\uB178 1+1 \uC774\uBCA4\uD2B8",
        isNew: true,
        createdAt: /* @__PURE__ */ new Date()
      },
      {
        id: 103,
        name: "\u{1F355} \uC5ED\uC0BC\uB3D9 \uD53C\uC790\uC9D1 \uB77C\uC9C0\uC0AC\uC774\uC988 30% \uD560\uC778",
        description: "\uC5ED\uC0BC\uB3D9 \uB9DB\uC9D1 \uD53C\uC790\uD5E4\uBE10\uC5D0\uC11C \uB77C\uC9C0\uC0AC\uC774\uC988 \uD53C\uC790 \uC8FC\uBB38\uC2DC 30% \uD560\uC778! \uCE58\uC988\uAC00 \uC9C4\uC9DC \uCB49\uCB49 \uB298\uC5B4\uB098\uC694",
        imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400",
        latitude: 37.5009,
        longitude: 127.0363,
        distance: 1.8,
        address: "\uC11C\uC6B8\uC2DC \uAC15\uB0A8\uAD6C \uC5ED\uC0BC\uB85C 789",
        openingEvent: "\uB77C\uC9C0\uC0AC\uC774\uC988 \uD53C\uC790 30% \uD560\uC778",
        isNew: true,
        createdAt: /* @__PURE__ */ new Date()
      }
    ];
    return nearbyDeals;
  }
  async getStoresByLocation(lat, lng, radius) {
    return Array.from(this.stores.values()).map((store) => ({
      ...store,
      distance: this.calculateDistance(lat, lng, store.latitude, store.longitude)
    })).filter((store) => store.distance <= radius);
  }
  async getDiscount(id) {
    return this.discounts.get(id);
  }
  async getDiscountWithUser(id) {
    const discount = this.discounts.get(id);
    if (!discount) return void 0;
    const user = discount.userId ? this.users.get(discount.userId) : null;
    const defaultUser = this.users.get(1);
    const userData = user || defaultUser;
    return {
      ...discount,
      user: userData || {
        id: 1,
        username: "\uC775\uBA85",
        kakaoId: null,
        email: null,
        profileImage: null,
        membershipType: "free",
        membershipExpiry: null,
        totalUploads: 0,
        totalLikes: 0,
        totalSaved: 0,
        points: 0,
        createdAt: /* @__PURE__ */ new Date()
      }
    };
  }
  async createDiscount(insertDiscount) {
    const id = this.currentDiscountId++;
    const discount = {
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
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1e3),
      createdAt: /* @__PURE__ */ new Date()
    };
    this.discounts.set(id, discount);
    if (discount.userId) {
      const user = this.users.get(discount.userId);
      if (user && user.totalUploads !== null) {
        user.totalUploads += 1;
        this.users.set(user.id, user);
      }
    }
    return discount;
  }
  async endDiscount(discountId, endedBy) {
    const discount = this.discounts.get(discountId);
    if (discount) {
      discount.isDiscountEnded = true;
      discount.discountEndedBy = endedBy;
      discount.discountEndedAt = /* @__PURE__ */ new Date();
      this.discounts.set(discountId, discount);
    }
  }
  async getHotDeals() {
    const activeDiscounts = Array.from(this.discounts.values()).filter((discount) => !discount.isDiscountEnded).sort((a, b) => (b.likes || 0) - (a.likes || 0));
    return activeDiscounts.map((discount) => ({
      ...discount,
      distance: 2.5
      // Mock distance for development
    }));
  }
  async getPremiumDeals(category) {
    let activeDiscounts = Array.from(this.discounts.values()).filter((discount) => !discount.isDiscountEnded).filter((discount) => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      return user?.membershipType === "premium";
    });
    if (category) {
      const categoryMapping = {
        "electronics-furniture": "\uAC00\uC804/\uAC00\uAD6C",
        "fashion-beauty": "\uD328\uC158/\uBDF0\uD2F0",
        "food-health": "\uC2DD\uD488/\uAC74\uAC15",
        "computer-games": "\uCEF4\uD4E8\uD130/\uAC8C\uC784",
        "travel-sports": "\uC5EC\uD589/\uC2A4\uD3EC\uCE20",
        "kids": "\uD0A4\uC988",
        "finance": "\uAE08\uC735",
        "education": "\uAD50\uC721",
        "pets-other": "\uC560\uC644\uB3D9\uBB3C/\uAE30\uD0C0",
        "international": "\uD574\uC678"
      };
      const koreanCategory = categoryMapping[category];
      if (koreanCategory) {
        activeDiscounts = activeDiscounts.filter((discount) => discount.category === koreanCategory);
      }
    }
    activeDiscounts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return activeDiscounts.map((discount) => ({
      ...discount,
      distance: 2.5
      // Mock distance for development
    }));
  }
  async getUserSharedDeals(category) {
    let activeDiscounts = Array.from(this.discounts.values()).filter((discount) => !discount.isDiscountEnded).filter((discount) => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      return user?.membershipType !== "premium";
    });
    if (category) {
      const categoryMapping = {
        "electronics-furniture": "\uAC00\uC804/\uAC00\uAD6C",
        "fashion-beauty": "\uD328\uC158/\uBDF0\uD2F0",
        "food-health": "\uC2DD\uD488/\uAC74\uAC15",
        "computer-games": "\uCEF4\uD4E8\uD130/\uAC8C\uC784",
        "travel-sports": "\uC5EC\uD589/\uC2A4\uD3EC\uCE20",
        "kids": "\uD0A4\uC988",
        "finance": "\uAE08\uC735",
        "education": "\uAD50\uC721",
        "pets-other": "\uC560\uC644\uB3D9\uBB3C/\uAE30\uD0C0",
        "international": "\uD574\uC678"
      };
      const mappedCategory = categoryMapping[category] || category;
      activeDiscounts = activeDiscounts.filter((discount) => discount.category === mappedCategory);
    }
    return activeDiscounts.map((discount) => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      return {
        ...discount,
        title: discount.title,
        content: discount.description,
        originalPrice: discount.originalPrice,
        discountPrice: discount.discountPrice,
        user: {
          id: user?.id || 1,
          username: user?.username || "\uC775\uBA85",
          profileImage: user?.profileImage || void 0
        }
      };
    });
  }
  async getUserUploads(userId) {
    return Array.from(this.discounts.values()).filter((discount) => discount.userId === userId);
  }
  async getDiscountsByCategory(category, sortBy = "latest") {
    let filteredDiscounts = Array.from(this.discounts.values()).filter((discount) => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      return user?.membershipType !== "premium";
    });
    const categoryMapping = {
      "electronics-furniture": "\uAC00\uC804/\uAC00\uAD6C",
      "fashion-beauty": "\uD328\uC158/\uBDF0\uD2F0",
      "food-health": "\uC2DD\uD488/\uAC74\uAC15",
      "computer-games": "\uCEF4\uD4E8\uD130/\uAC8C\uC784",
      "travel-sports": "\uC5EC\uD589/\uC2A4\uD3EC\uCE20",
      "kids": "\uD0A4\uC988",
      "finance": "\uAE08\uC735",
      "education": "\uAD50\uC721",
      "pets-other": "\uC560\uC644\uB3D9\uBB3C/\uAE30\uD0C0",
      "international": "\uD574\uC678"
    };
    if (category !== "\uC804\uCCB4") {
      const mappedCategory = categoryMapping[category] || category;
      filteredDiscounts = filteredDiscounts.filter((discount) => discount.category === mappedCategory);
    }
    filteredDiscounts = filteredDiscounts.filter((discount) => !discount.isDiscountEnded);
    switch (sortBy) {
      case "popular":
        filteredDiscounts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
        break;
      case "discount":
        filteredDiscounts.sort((a, b) => {
          const discountA = (a.originalPrice - a.discountPrice) / a.originalPrice * 100;
          const discountB = (b.originalPrice - b.discountPrice) / b.originalPrice * 100;
          return discountB - discountA;
        });
        break;
      default:
        filteredDiscounts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    return filteredDiscounts.map((discount) => ({
      ...discount,
      distance: 2.5
      // Mock distance for development
    }));
  }
  async getFeaturedDiscounts() {
    return Array.from(this.featuredDiscounts.values());
  }
  async createFeaturedDiscount(insertFeaturedDiscount) {
    const id = this.currentFeaturedDiscountId++;
    const featuredDiscount = {
      ...insertFeaturedDiscount,
      id,
      active: true,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.featuredDiscounts.set(id, featuredDiscount);
    return featuredDiscount;
  }
  async getSavedDiscounts(userId) {
    const userSavedDiscounts = Array.from(this.savedDiscounts.values()).filter((saved) => saved.userId === userId);
    const discounts2 = [];
    for (const saved of userSavedDiscounts) {
      const discount = this.discounts.get(saved.discountId);
      if (discount) {
        discounts2.push(discount);
      }
    }
    return discounts2;
  }
  async saveDiscount(insertSavedDiscount) {
    const id = this.currentSavedDiscountId++;
    const savedDiscount = {
      ...insertSavedDiscount,
      id,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.savedDiscounts.set(id, savedDiscount);
    const user = this.users.get(insertSavedDiscount.userId);
    if (user && user.totalSaved !== null) {
      user.totalSaved += 1;
      this.users.set(user.id, user);
    }
    return savedDiscount;
  }
  async unsaveDiscount(userId, discountId) {
    const savedDiscount = Array.from(this.savedDiscounts.values()).find((saved) => saved.userId === userId && saved.discountId === discountId);
    if (savedDiscount) {
      this.savedDiscounts.delete(savedDiscount.id);
      const user = this.users.get(userId);
      if (user && user.totalSaved !== null && user.totalSaved > 0) {
        user.totalSaved -= 1;
        this.users.set(user.id, user);
      }
    }
  }
  async getNotifications(userId) {
    return Array.from(this.notifications.values()).filter((notification) => notification.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  async createNotification(insertNotification) {
    const id = this.currentNotificationId++;
    const notification = {
      ...insertNotification,
      id,
      relatedItemId: insertNotification.relatedItemId || null,
      isRead: false,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.notifications.set(id, notification);
    return notification;
  }
  async markNotificationAsRead(id) {
    const notification = this.notifications.get(id);
    if (notification) {
      notification.isRead = true;
      this.notifications.set(id, notification);
    }
  }
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    return d;
  }
  deg2rad(deg) {
    return deg * (Math.PI / 180);
  }
  // Admin operations
  async getAllDiscountsForAdmin() {
    return Array.from(this.discounts.values()).map((discount) => {
      const user = discount.userId ? this.users.get(discount.userId) : null;
      let section = "community";
      if (user?.membershipType === "premium") {
        section = "premium";
      }
      if (discount.likes && discount.likes > 10) {
        section = "hot";
      }
      return {
        ...discount,
        user: user ? {
          id: user.id,
          username: user.username,
          profileImage: user.profileImage || void 0
        } : void 0,
        position: 0,
        isActive: !discount.isDiscountEnded,
        category: discount.category,
        section
      };
    });
  }
  async updateDiscountAdmin(id, updates) {
    const discount = this.discounts.get(id);
    if (!discount) return;
    const updatedDiscount = { ...discount };
    if (updates.title !== void 0) updatedDiscount.title = updates.title;
    if (updates.storeName !== void 0) updatedDiscount.storeName = updates.storeName;
    if (updates.originalPrice !== void 0) updatedDiscount.originalPrice = updates.originalPrice;
    if (updates.discountPrice !== void 0) updatedDiscount.discountPrice = updates.discountPrice;
    if (updates.category !== void 0) updatedDiscount.category = updates.category;
    if (updates.isActive !== void 0) {
      updatedDiscount.isDiscountEnded = !updates.isActive;
      if (!updates.isActive) {
        updatedDiscount.discountEndedBy = "admin";
        updatedDiscount.discountEndedAt = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
    this.discounts.set(id, updatedDiscount);
  }
  async deleteDiscountAdmin(id) {
    this.discounts.delete(id);
    Array.from(this.savedDiscounts.entries()).forEach(([savedId, saved]) => {
      if (saved.discountId === id) {
        this.savedDiscounts.delete(savedId);
      }
    });
  }
  async getAdminStats() {
    const allDiscounts = Array.from(this.discounts.values());
    const activeProducts = allDiscounts.filter((d) => !d.isDiscountEnded).length;
    return {
      totalProducts: allDiscounts.length,
      activeProducts,
      totalUsers: this.users.size,
      totalViews: allDiscounts.reduce((sum, d) => sum + (d.likes || 0), 0)
    };
  }
  // Announcement operations
  async getAnnouncements() {
    return Array.from(this.announcements.values()).filter((announcement) => announcement.isVisible).sort((a, b) => {
      const priorityOrder = { important: 3, normal: 2, temporary: 1 };
      const aPriority = priorityOrder[a.priority] || 2;
      const bPriority = priorityOrder[b.priority] || 2;
      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }
  async createAnnouncement(insertAnnouncement) {
    const announcement = {
      id: this.currentAnnouncementId++,
      ...insertAnnouncement,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: /* @__PURE__ */ new Date()
    };
    this.announcements.set(announcement.id, announcement);
    return announcement;
  }
  async updateAnnouncement(id, updates) {
    const announcement = this.announcements.get(id);
    if (announcement) {
      const updatedAnnouncement = {
        ...announcement,
        ...updates,
        updatedAt: /* @__PURE__ */ new Date()
      };
      this.announcements.set(id, updatedAnnouncement);
    }
  }
  async deleteAnnouncement(id) {
    this.announcements.delete(id);
  }
  // Keyword alert operations
  async getKeywordAlerts(userId) {
    return Array.from(this.keywordAlerts.values()).filter((alert) => alert.userId === userId);
  }
  async createKeywordAlert(insertKeywordAlert) {
    const id = this.currentKeywordAlertId++;
    const keywordAlert = {
      id,
      userId: insertKeywordAlert.userId,
      keyword: insertKeywordAlert.keyword,
      isActive: true,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.keywordAlerts.set(id, keywordAlert);
    return keywordAlert;
  }
  async deleteKeywordAlert(id) {
    this.keywordAlerts.delete(id);
  }
  async toggleKeywordAlert(id, isActive) {
    const alert = this.keywordAlerts.get(id);
    if (alert) {
      alert.isActive = isActive;
      this.keywordAlerts.set(id, alert);
    }
  }
  async checkKeywordMatches(title, description) {
    const activeAlerts = Array.from(this.keywordAlerts.values()).filter((alert) => alert.isActive);
    const content = `${title} ${description}`.toLowerCase();
    return activeAlerts.filter((alert) => {
      const keyword = alert.keyword.toLowerCase();
      return content.includes(keyword);
    });
  }
};
var storageInstance;
var initializeStorage = async () => {
  try {
    const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
    const { db: db2 } = await Promise.resolve().then(() => (init_firebase_config(), firebase_config_exports));
    if (db2) {
      console.log("[Storage] Using Firestore storage for product data");
      return new FirestoreStorage2();
    } else {
      console.log("[Storage] Firebase not available, using memory storage");
      return new MemStorage();
    }
  } catch (error) {
    console.log("[Storage] Error initializing Firestore, using memory storage:", error);
    return new MemStorage();
  }
};
storageInstance = new MemStorage();
initializeStorage().then((storage2) => {
  storageInstance = storage2;
  console.log("[Storage] Storage initialization complete");
});
var storage = new Proxy({}, {
  get(target, prop) {
    return storageInstance[prop];
  }
});

// server/routes.ts
import multer from "multer";
import path from "path";
import fs from "fs";

// shared/schema.ts
import { pgTable, text, serial, integer, boolean, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  kakaoId: text("kakao_id").unique(),
  username: text("username").notNull(),
  email: text("email"),
  profileImage: text("profile_image"),
  membershipType: text("membership_type").default("free"),
  // 'free', 'premium', 'business'
  membershipExpiry: timestamp("membership_expiry"),
  totalUploads: integer("total_uploads").default(0),
  totalLikes: integer("total_likes").default(0),
  totalSaved: integer("total_saved").default(0),
  points: integer("points").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  address: text("address").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  openingEvent: text("opening_event"),
  isNew: boolean("is_new").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var discounts = pgTable("discounts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  storeName: text("store_name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  additionalImages: text("additional_images").array(),
  // for premium users (up to 3 images)
  originalPrice: integer("original_price").notNull(),
  discountPrice: integer("discount_price").notNull(),
  category: text("category").notNull(),
  saleStartDate: timestamp("sale_start_date"),
  saleEndDate: timestamp("sale_end_date"),
  websiteUrl: text("website_url"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  userId: integer("user_id").references(() => users.id),
  likes: integer("likes").default(0),
  dislikes: integer("dislikes").default(0),
  comments: integer("comments").default(0),
  isDiscountEnded: boolean("is_discount_ended").default(false),
  // 할인 종료 여부
  discountEndedBy: text("discount_ended_by"),
  // 종료한 사람 (user/admin)
  discountEndedAt: timestamp("discount_ended_at"),
  // 종료 시간
  expiresAt: timestamp("expires_at").notNull(),
  // 7 days from creation
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var featuredDiscounts = pgTable("featured_discounts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  brandName: text("brand_name").notNull(),
  brandLogo: text("brand_logo").notNull(),
  imageUrl: text("image_url").notNull(),
  discountPercentage: integer("discount_percentage").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var savedDiscounts = pgTable("saved_discounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  discountId: integer("discount_id").references(() => discounts.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var keywordAlerts = pgTable("keyword_alerts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  keyword: text("keyword").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  discountId: integer("discount_id").references(() => discounts.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  paypalOrderId: text("paypal_order_id").unique(),
  amount: integer("amount").notNull(),
  // in cents
  currency: text("currency").default("USD"),
  status: text("status").notNull(),
  // 'pending', 'completed', 'failed'
  membershipType: text("membership_type").notNull(),
  // 'premium', 'business'
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(),
  // 'discount', 'store', 'system', 'keyword_alert'
  title: text("title").notNull(),
  message: text("message").notNull(),
  relatedItemId: integer("related_item_id"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: text("priority").default("normal"),
  isVisible: boolean("is_visible").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  totalUploads: true,
  totalLikes: true,
  totalSaved: true,
  points: true
});
var insertStoreSchema = createInsertSchema(stores).omit({
  id: true,
  createdAt: true,
  isNew: true
});
var insertDiscountSchema = createInsertSchema(discounts).omit({
  id: true,
  createdAt: true,
  likes: true,
  comments: true,
  expiresAt: true
});
var insertFeaturedDiscountSchema = createInsertSchema(featuredDiscounts).omit({
  id: true,
  createdAt: true,
  active: true
});
var insertSavedDiscountSchema = createInsertSchema(savedDiscounts).omit({
  id: true,
  createdAt: true
});
var insertKeywordAlertSchema = createInsertSchema(keywordAlerts).omit({
  id: true,
  createdAt: true,
  isActive: true
});
var insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
  likes: true
});
var insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true
});
var insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  isRead: true
});
var insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// server/routes.ts
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
var upload = multer({
  storage: multer.diskStorage({
    destination: function(req, file, cb) {
      const uploadDir = path.join(process.cwd(), "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: function(req, file, cb) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024
    // 5MB limit
  },
  fileFilter: function(req, file, cb) {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Invalid file type. Only JPEG, PNG and GIF are allowed.");
      error.name = "INVALID_FILE_TYPE";
      return cb(error, false);
    }
    cb(null, true);
  }
});
async function registerRoutes(app2) {
  const httpServer = createServer(app2);
  const isAdmin = (req, res, next) => {
    console.log("Admin middleware check:", {
      hasSession: !!req.session,
      isAdmin: req.session?.isAdmin,
      adminId: req.session?.adminId
    });
    const isAdminUser = req.session && req.session.isAdmin === true;
    if (!isAdminUser) {
      return res.status(403).json({ error: "Admin access required" });
    }
    next();
  };
  const validateRequest = (schema) => {
    return (req, res, next) => {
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
  app2.use("/uploads", (req, res, next) => {
    const filePath = path.join(process.cwd(), "uploads", req.path);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      next();
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { username, kakaoId } = req.body;
      let user;
      if (username) {
        user = await storage.getUserByUsername(username);
      }
      if (!user) {
        user = await storage.createUser({
          username: username || `user_${Date.now()}`,
          kakaoId: kakaoId || null
        });
      }
      currentUser = { id: user.id, username: user.username };
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          profileImage: user.profileImage
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });
  app2.post("/api/auth/logout", async (req, res) => {
    try {
      currentUser = null;
      res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ error: "Logout failed" });
    }
  });
  app2.get("/api/auth/user", async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const userProfile = await storage.getUserProfile(currentUser.id);
      if (!userProfile) {
        currentUser = null;
        return res.status(404).json({ error: "User not found" });
      }
      res.json(userProfile);
    } catch (error) {
      console.error("Error fetching current user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });
  app2.post("/api/admin/login", async (req, res) => {
    try {
      const { id, password } = req.body;
      if (id === "clipit" && password === "09020919") {
        req.session.isAdmin = true;
        req.session.adminId = id;
        res.json({
          success: true,
          message: "Admin login successful"
        });
      } else {
        res.status(401).json({
          error: "Invalid credentials"
        });
      }
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ error: "Admin login failed" });
    }
  });
  app2.post("/api/admin/logout", async (req, res) => {
    try {
      req.session.isAdmin = false;
      req.session.adminId = null;
      res.json({
        success: true,
        message: "Admin logout successful"
      });
    } catch (error) {
      console.error("Admin logout error:", error);
      res.status(500).json({ error: "Admin logout failed" });
    }
  });
  app2.get("/api/discounts/featured", async (req, res) => {
    try {
      const featuredDiscounts2 = await storage.getFeaturedDiscounts();
      res.json(featuredDiscounts2);
    } catch (error) {
      console.error("Error fetching featured discounts:", error);
      res.status(500).json({ error: "Failed to fetch featured discounts" });
    }
  });
  app2.get("/api/discounts/category/:category", async (req, res) => {
    try {
      const { category } = req.params;
      const { sortBy = "latest" } = req.query;
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      const categoryDeals = await firestoreStorage.getDiscountsByCategory(category, sortBy);
      res.json(categoryDeals);
    } catch (error) {
      console.error("Error fetching category discounts from Firestore:", error);
      res.status(500).json({ error: "Failed to fetch category discounts" });
    }
  });
  app2.get("/api/discounts/hot", async (req, res) => {
    try {
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      const hotDeals = await firestoreStorage.getHotDeals();
      res.json(hotDeals);
    } catch (error) {
      console.error("Error fetching hot deals from Firestore:", error);
      res.status(500).json({ error: "Failed to fetch hot deals" });
    }
  });
  app2.get("/api/discounts/premium", async (req, res) => {
    try {
      const { category } = req.query;
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      const premiumDeals = await firestoreStorage.getPremiumDeals(category);
      res.json(premiumDeals);
    } catch (error) {
      console.error("Error fetching premium deals from Firestore:", error);
      res.status(500).json({ error: "Failed to fetch premium deals" });
    }
  });
  app2.get("/api/discounts/community", async (req, res) => {
    try {
      const { category } = req.query;
      console.log("Fetching user shared deals for category:", category);
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      const userDeals = await firestoreStorage.getUserSharedDeals(category);
      console.log("User deals result:", userDeals ? userDeals.length : "null");
      res.json(userDeals || []);
    } catch (error) {
      console.error("Error fetching user shared deals from Firestore:", error);
      res.status(500).json({ error: "Failed to fetch user shared deals" });
    }
  });
  app2.get("/api/discounts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid discount ID" });
      }
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      const discount = await firestoreStorage.getDiscountWithUser(id);
      if (!discount) {
        return res.status(404).json({ error: "Discount not found" });
      }
      res.json(discount);
    } catch (error) {
      console.error("Error fetching discount:", error);
      res.status(500).json({ error: "Failed to fetch discount" });
    }
  });
  app2.post("/api/discounts/:id/end", async (req, res) => {
    try {
      const { id } = req.params;
      const { endedBy = "user" } = req.body;
      const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
      const firestoreStorage = new FirestoreStorage2();
      await firestoreStorage.endDiscount(parseInt(id), endedBy);
      res.json({ success: true, message: "Discount ended successfully" });
    } catch (error) {
      console.error("Error ending discount:", error);
      res.status(500).json({ error: "Failed to end discount" });
    }
  });
  app2.post("/api/discounts", upload.single("image"), async (req, res) => {
    try {
      console.log("=== UPLOAD REQUEST DEBUG ===");
      console.log("Content-Type:", req.headers["content-type"]);
      console.log("req.body:", req.body);
      console.log("req.file:", req.file);
      const discountData = { ...req.body };
      if (!discountData.title || discountData.title.trim() === "") {
        return res.status(400).json({ error: "\uC81C\uBAA9\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      if (!discountData.storeName || discountData.storeName.trim() === "") {
        return res.status(400).json({ error: "\uC0C1\uC810\uBA85\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      if (!discountData.description || discountData.description.trim() === "") {
        return res.status(400).json({ error: "\uC124\uBA85\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      if (!discountData.originalPrice || isNaN(parseInt(discountData.originalPrice))) {
        return res.status(400).json({ error: "\uC815\uAC00\uB97C \uC62C\uBC14\uB974\uAC8C \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      discountData.originalPrice = parseInt(discountData.originalPrice);
      if (!discountData.discountPrice || isNaN(parseInt(discountData.discountPrice))) {
        return res.status(400).json({ error: "\uD560\uC778\uAC00\uB97C \uC62C\uBC14\uB974\uAC8C \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      discountData.discountPrice = parseInt(discountData.discountPrice);
      if (!discountData.category || discountData.category.trim() === "") {
        return res.status(400).json({ error: "\uCE74\uD14C\uACE0\uB9AC\uB97C \uC120\uD0DD\uD574\uC8FC\uC138\uC694." });
      }
      discountData.latitude = discountData.latitude ? parseFloat(discountData.latitude) : 37.5665;
      discountData.longitude = discountData.longitude ? parseFloat(discountData.longitude) : 126.978;
      discountData.userId = discountData.userId ? parseInt(discountData.userId) : 3;
      discountData.websiteUrl = discountData.url || null;
      discountData.additionalImages = null;
      discountData.saleStartDate = null;
      discountData.saleEndDate = null;
      discountData.likes = 0;
      discountData.dislikes = 0;
      discountData.comments = 0;
      discountData.isDiscountEnded = false;
      discountData.discountEndedBy = null;
      discountData.discountEndedAt = null;
      console.log("Upload request - file:", req.file ? "present" : "missing");
      console.log("Upload request - body imageUrl:", discountData.imageUrl);
      if (req.file) {
        discountData.imageUrl = `/uploads/${req.file.filename}`;
        console.log("Using uploaded file:", discountData.imageUrl);
      } else if (discountData.imageUrl) {
        console.log("Using provided imageUrl:", discountData.imageUrl);
      } else {
        discountData.imageUrl = "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=500";
        console.log("Using default image for demo");
      }
      const user = await storage.getUser(discountData.userId);
      if (user?.membershipType === "premium") {
        const featuredDiscountData = {
          title: discountData.title,
          brandName: discountData.storeName,
          brandLogo: discountData.imageUrl,
          imageUrl: discountData.imageUrl,
          discountPercentage: Math.round((discountData.originalPrice - discountData.discountPrice) / discountData.originalPrice * 100),
          startDate: (/* @__PURE__ */ new Date()).toISOString(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1e3).toISOString()
          // 7 days from now
        };
        const newFeaturedDiscount = await storage.createFeaturedDiscount(featuredDiscountData);
        res.status(201).json(newFeaturedDiscount);
      } else {
        const { FirestoreStorage: FirestoreStorage2 } = await Promise.resolve().then(() => (init_firestore_storage(), firestore_storage_exports));
        const firestoreStorage = new FirestoreStorage2();
        const newDiscount = await firestoreStorage.createDiscount(discountData);
        console.log("Successfully created discount in Firestore:", newDiscount.id);
        const matchedAlerts = await storage.checkKeywordMatches(discountData.title, discountData.description);
        for (const alert of matchedAlerts) {
          await storage.createNotification({
            userId: alert.userId,
            type: "keyword_alert",
            title: `\uD0A4\uC6CC\uB4DC \uC54C\uB9BC: ${alert.keyword}`,
            message: `\uB4F1\uB85D\uD558\uC2E0 \uD0A4\uC6CC\uB4DC "${alert.keyword}"\uC640 \uC77C\uCE58\uD558\uB294 \uC0C8\uB85C\uC6B4 \uD560\uC778 \uC0C1\uD488\uC774 \uB4F1\uB85D\uB418\uC5C8\uC2B5\uB2C8\uB2E4: ${discountData.title}`,
            relatedItemId: newDiscount.id
          });
        }
        res.status(201).json(newDiscount);
      }
    } catch (error) {
      console.error("Error creating discount:", error);
      res.status(500).json({ error: "Failed to create discount" });
    }
  });
  app2.delete("/api/discounts/:id", async (req, res) => {
    try {
      const discountId = parseInt(req.params.id);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: "Invalid discount ID" });
      }
      await storage.endDiscount(discountId, "deleted");
      res.json({ message: "Discount deleted successfully" });
    } catch (error) {
      console.error("Error deleting discount:", error);
      res.status(500).json({ error: "Failed to delete discount" });
    }
  });
  app2.patch("/api/discounts/:id/end", async (req, res) => {
    try {
      const discountId = parseInt(req.params.id);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: "Invalid discount ID" });
      }
      await storage.endDiscount(discountId, "ended by owner");
      res.json({ message: "Discount ended successfully" });
    } catch (error) {
      console.error("Error ending discount:", error);
      res.status(500).json({ error: "Failed to end discount" });
    }
  });
  app2.get("/api/stores/new", async (req, res) => {
    try {
      const newStores = await storage.getNewStores();
      res.json(newStores);
    } catch (error) {
      console.error("Error fetching new stores:", error);
      res.status(500).json({ error: "Failed to fetch new stores" });
    }
  });
  app2.get("/api/stores/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid store ID" });
      }
      const store = await storage.getStore(id);
      if (!store) {
        return res.status(404).json({ error: "Store not found" });
      }
      res.json(store);
    } catch (error) {
      console.error("Error fetching store:", error);
      res.status(500).json({ error: "Failed to fetch store" });
    }
  });
  app2.post("/api/stores", upload.single("image"), validateRequest(insertStoreSchema), async (req, res) => {
    try {
      const storeData = { ...req.body };
      if (storeData.latitude) {
        storeData.latitude = parseFloat(storeData.latitude);
      }
      if (storeData.longitude) {
        storeData.longitude = parseFloat(storeData.longitude);
      }
      if (req.file) {
        storeData.imageUrl = `/uploads/${req.file.filename}`;
      }
      const newStore = await storage.createStore(storeData);
      res.status(201).json(newStore);
    } catch (error) {
      console.error("Error creating store:", error);
      res.status(500).json({ error: "Failed to create store" });
    }
  });
  app2.get("/api/stores/nearby", async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat);
      const lng = parseFloat(req.query.lng);
      const radius = parseFloat(req.query.radius) || 5;
      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: "Valid latitude and longitude are required" });
      }
      const nearbyStores = await storage.getStoresByLocation(lat, lng, radius);
      res.json(nearbyStores);
    } catch (error) {
      console.error("Error fetching nearby stores:", error);
      res.status(500).json({ error: "Failed to fetch nearby stores" });
    }
  });
  app2.get("/api/user/profile", async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const userProfile = await storage.getUserProfile(currentUser.id);
      if (!userProfile) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(userProfile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ error: "Failed to fetch user profile" });
    }
  });
  app2.patch("/api/user/profile", async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const { username, bio } = req.body;
      if (!username || !username.trim()) {
        return res.status(400).json({ error: "\uC0AC\uC6A9\uC790\uBA85\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694." });
      }
      await storage.updateUserProfile(currentUser.id, { username: username.trim(), bio });
      const updatedUser = await storage.getUserProfile(currentUser.id);
      currentUser.username = username.trim();
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ error: "Failed to update user profile" });
    }
  });
  app2.post("/api/user/profile-image", upload.single("profileImage"), async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const imageUrl = `/uploads/${req.file.filename}`;
      await storage.updateUserProfileImage(currentUser.id, imageUrl);
      res.json({
        message: "Profile image updated successfully",
        imageUrl
      });
    } catch (error) {
      console.error("Error uploading profile image:", error);
      res.status(500).json({ error: "Failed to upload profile image" });
    }
  });
  app2.get("/api/admin/all-products", async (req, res) => {
    try {
      const hotDeals = await storage.getHotDeals();
      const premiumDeals = await storage.getPremiumDeals();
      const userDeals = await storage.getUserSharedDeals();
      const allDeals = [...hotDeals, ...premiumDeals, ...userDeals];
      const uniqueDeals = allDeals.filter(
        (deal, index, self) => index === self.findIndex((d) => d.id === deal.id)
      );
      res.json({
        total: uniqueDeals.length,
        products: uniqueDeals
      });
    } catch (error) {
      console.error("Failed to get all products:", error);
      res.status(500).json({ error: "Failed to get all products" });
    }
  });
  app2.get("/api/user/uploads", async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const userUploads = await storage.getUserUploads(currentUser.id);
      res.json(userUploads);
    } catch (error) {
      console.error("Error fetching user uploads:", error);
      res.status(500).json({ error: "Failed to fetch user uploads" });
    }
  });
  app2.get("/api/user/saved", async (req, res) => {
    try {
      if (!currentUser) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const savedDiscounts2 = await storage.getSavedDiscounts(currentUser.id);
      res.json(savedDiscounts2);
    } catch (error) {
      console.error("Error fetching saved discounts:", error);
      res.status(500).json({ error: "Failed to fetch saved discounts" });
    }
  });
  app2.post("/api/user/save-discount", validateRequest(insertSavedDiscountSchema), async (req, res) => {
    try {
      if (!req.body.userId) {
        req.body.userId = 1;
      }
      const savedDiscount = await storage.saveDiscount(req.body);
      res.status(201).json(savedDiscount);
    } catch (error) {
      console.error("Error saving discount:", error);
      res.status(500).json({ error: "Failed to save discount" });
    }
  });
  app2.delete("/api/user/unsave-discount/:discountId", async (req, res) => {
    try {
      const discountId = parseInt(req.params.discountId);
      if (isNaN(discountId)) {
        return res.status(400).json({ error: "Invalid discount ID" });
      }
      const userId = 1;
      await storage.unsaveDiscount(userId, discountId);
      res.status(204).send();
    } catch (error) {
      console.error("Error unsaving discount:", error);
      res.status(500).json({ error: "Failed to unsave discount" });
    }
  });
  app2.get("/api/notifications", async (req, res) => {
    try {
      const userId = 1;
      const notifications2 = await storage.getNotifications(userId);
      res.json(notifications2);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });
  app2.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid notification ID" });
      }
      await storage.markNotificationAsRead(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });
  app2.get("/api/user/keyword-alerts", async (req, res) => {
    try {
      const userId = 1;
      const keywordAlerts2 = await storage.getKeywordAlerts(userId);
      res.json(keywordAlerts2);
    } catch (error) {
      console.error("Error fetching keyword alerts:", error);
      res.status(500).json({ error: "Failed to fetch keyword alerts" });
    }
  });
  app2.post("/api/user/keyword-alerts", async (req, res) => {
    try {
      const keywordData = { ...req.body, userId: 1 };
      const keywordAlert = await storage.createKeywordAlert(keywordData);
      res.status(201).json(keywordAlert);
    } catch (error) {
      console.error("Error creating keyword alert:", error);
      res.status(500).json({ error: "Failed to create keyword alert" });
    }
  });
  app2.delete("/api/user/keyword-alerts/:id", async (req, res) => {
    try {
      const alertId = parseInt(req.params.id);
      if (isNaN(alertId)) {
        return res.status(400).json({ error: "Invalid alert ID" });
      }
      await storage.deleteKeywordAlert(alertId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting keyword alert:", error);
      res.status(500).json({ error: "Failed to delete keyword alert" });
    }
  });
  app2.patch("/api/user/keyword-alerts/:id/toggle", async (req, res) => {
    try {
      const alertId = parseInt(req.params.id);
      const { isActive } = req.body;
      if (isNaN(alertId) || typeof isActive !== "boolean") {
        return res.status(400).json({ error: "Invalid parameters" });
      }
      await storage.toggleKeywordAlert(alertId, isActive);
      res.json({ message: "Alert status updated" });
    } catch (error) {
      console.error("Error toggling keyword alert:", error);
      res.status(500).json({ error: "Failed to toggle keyword alert" });
    }
  });
  app2.get("/api/admin/stats", isAdmin, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });
  app2.get("/api/admin/products", isAdmin, async (req, res) => {
    try {
      const products = await storage.getAllDiscountsForAdmin();
      res.json(products);
    } catch (error) {
      console.error("Error fetching admin products:", error);
      res.status(500).json({ error: "Failed to fetch admin products" });
    }
  });
  app2.patch("/api/admin/products/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      await storage.updateDiscountAdmin(id, req.body);
      res.json({ message: "Product updated successfully" });
    } catch (error) {
      console.error("Error updating admin product:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  });
  app2.delete("/api/admin/products/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      await storage.deleteDiscountAdmin(id);
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      console.error("Error deleting admin product:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });
  app2.patch("/api/admin/products/:id/end-discount", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      const { endedBy } = req.body;
      await storage.endDiscount(id, endedBy || "admin");
      res.json({ message: "Discount ended successfully" });
    } catch (error) {
      console.error("Error ending discount:", error);
      res.status(500).json({ error: "Failed to end discount" });
    }
  });
  app2.get("/api/announcements", async (req, res) => {
    try {
      const announcements2 = await storage.getAnnouncements();
      res.json(announcements2);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });
  app2.post("/api/announcements", async (req, res) => {
    try {
      const announcement = await storage.createAnnouncement(req.body);
      res.status(201).json(announcement);
    } catch (error) {
      console.error("Error creating announcement:", error);
      res.status(500).json({ error: "Failed to create announcement" });
    }
  });
  app2.patch("/api/announcements/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid announcement ID" });
      }
      await storage.updateAnnouncement(id, req.body);
      res.status(200).json({ message: "Announcement updated successfully" });
    } catch (error) {
      console.error("Error updating announcement:", error);
      res.status(500).json({ error: "Failed to update announcement" });
    }
  });
  app2.delete("/api/announcements/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid announcement ID" });
      }
      await storage.deleteAnnouncement(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting announcement:", error);
      res.status(500).json({ error: "Failed to delete announcement" });
    }
  });
  app2.get("/paypal/setup", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });
  app2.post("/paypal/order", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });
  app2.post("/paypal/order/:orderID/capture", async (req, res) => {
    res.json({ error: "PayPal not configured" });
  });
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs2 from "fs";
import path3 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path2 from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path2.resolve(import.meta.dirname, "client", "src"),
      "@shared": path2.resolve(import.meta.dirname, "shared"),
      "@assets": path2.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path2.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path2.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path3.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path3.resolve(import.meta.dirname, "public");
  if (!fs2.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path3.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "clipit-admin-secret-key",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1e3
    // 24 hours
  }
}));
app.use((req, res, next) => {
  const start = Date.now();
  const path4 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path4.startsWith("/api")) {
      let logLine = `${req.method} ${path4} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = 5e3;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
