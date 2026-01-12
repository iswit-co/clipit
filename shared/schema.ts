import { pgTable, text, serial, integer, boolean, timestamp, doublePrecision, varchar, unique, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email"),
  password: text("password").notNull(), // hashed password
  profileImage: text("profile_image"),
  membershipType: text("membership_type").default("free"), // 'free', 'premium', 'business'
  membershipStatus: text("membership_status").default("active"), // 'pending', 'active', 'rejected'
  membershipExpiry: timestamp("membership_expiry"),
  weeklyAdsUsed: integer("weekly_ads_used").default(0),
  weeklyAdsResetDate: timestamp("weekly_ads_reset_date"),
  totalUploads: integer("total_uploads").default(0),
  totalLikes: integer("total_likes").default(0),
  totalSaved: integer("total_saved").default(0),
  points: integer("points").default(0),
  googleId: text("google_id"), // Google OAuth ID
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Premium membership applications table
export const premiumApplications = pgTable("premium_applications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  planType: text("plan_type").notNull(), // 'premium', 'business'
  status: text("status").default("pending"), // 'pending', 'approved', 'rejected'
  applicationDate: timestamp("application_date").defaultNow().notNull(),
  approvedDate: timestamp("approved_date"),
  approvedBy: text("approved_by"),
  rejectionReason: text("rejection_reason"),
  paymentAmount: integer("payment_amount"),
  paymentStatus: text("payment_status").default("pending"), // 'pending', 'completed', 'failed'
});

// Stores table
export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  address: text("address").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  openingEvent: text("opening_event"),
  isNew: boolean("is_new").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Discounts table
export const discounts = pgTable("discounts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  storeName: text("store_name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  additionalImages: text("additional_images").array(), // for premium users (up to 3 images)
  originalPrice: integer("original_price").notNull(),
  discountPrice: integer("discount_price").notNull(),
  category: text("category").notNull(),
  saleStartDate: timestamp("sale_start_date"),
  saleEndDate: timestamp("sale_end_date"),
  websiteUrl: text("website_url"),
  address: text("address"), // 프리미엄 회원 전용 상세 주소
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  region: text("region"), // 지역/시/도 (서울특별시, 부산광역시, 경기도 등)
  city: text("city"), // 시/군/구 (강남구, 해운대구, 수원시 등)
  userId: integer("user_id").references(() => users.id),
  likes: integer("likes").default(0),
  dislikes: integer("dislikes").default(0),
  comments: integer("comments").default(0),
  isDiscountEnded: boolean("is_discount_ended").default(false), // 할인 종료 여부
  discountEndedBy: text("discount_ended_by"), // 종료한 사람 (user/admin)
  discountEndedAt: timestamp("discount_ended_at"), // 종료 시간
  expiresAt: timestamp("expires_at").notNull(), // 7 days from creation
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Featured discounts table (for special advertisements/carousel)
export const featuredDiscounts = pgTable("featured_discounts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  brandName: text("brand_name").notNull(),
  brandLogo: text("brand_logo").notNull(),
  imageUrl: text("image_url").notNull(),
  discountPercentage: integer("discount_percentage").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User saved discounts (favorites)
export const savedDiscounts = pgTable("saved_discounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  discountId: integer("discount_id").references(() => discounts.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User keyword alerts
export const keywordAlerts = pgTable("keyword_alerts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  keyword: text("keyword").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Comments system
export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  discountId: integer("discount_id").references(() => discounts.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Payments table for premium subscriptions
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  paypalOrderId: text("paypal_order_id").unique(),
  amount: integer("amount").notNull(), // in cents
  currency: text("currency").default("USD"),
  status: text("status").notNull(), // 'pending', 'completed', 'failed'
  membershipType: text("membership_type").notNull(), // 'premium', 'business'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // 'discount', 'store', 'system', 'keyword_alert'
  title: text("title").notNull(),
  message: text("message").notNull(),
  relatedItemId: integer("related_item_id"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Announcements
export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: text("priority").default("normal"),
  isVisible: boolean("is_visible").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Banners
export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  imageUrl: text("image_url").notNull(),
  category: text("category").notNull(), // main, premium, category name
  backgroundColor: text("background_color"),
  priority: text("priority").default("normal"), // high, normal, low
  isActive: boolean("is_active").default(true),
  mobileOnly: boolean("mobile_only").default(false),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Follows table for user following relationships
export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  followerId: integer("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  followingId: integer("following_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  // Prevent duplicate follows and ensure uniqueness
  unique("unique_follow").on(table.followerId, table.followingId),
  index("idx_follower").on(table.followerId),
  index("idx_following").on(table.followingId),
]);

// Homepage search terms management table
export const searchTerms = pgTable("search_terms", {
  id: serial("id").primaryKey(),
  term: text("term").notNull().unique(),
  category: text("category").notNull(), // 'trending', 'recommended', 'popular'
  priority: integer("priority").default(0), // Higher number = higher priority
  isActive: boolean("is_active").default(true),
  clickCount: integer("click_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Support messages table for customer inquiries
export const supportMessages = pgTable("support_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"), // nullable for anonymous inquiries
  name: text("name").notNull(),
  email: text("email").notNull(),
  category: text("category").notNull(), // '계정문의', '결제문의', '기술지원', '기타'
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").default("pending"), // 'pending', 'in_progress', 'resolved', 'closed'
  priority: text("priority").default("normal"), // 'low', 'normal', 'high', 'urgent'
  adminResponse: text("admin_response"),
  adminId: integer("admin_id"), // ID of admin who responded
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Create schemas for insert operations
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  totalUploads: true,
  totalLikes: true,
  totalSaved: true,
  points: true,
  weeklyAdsUsed: true,
  weeklyAdsResetDate: true,
  membershipStatus: true,
});

export const insertPremiumApplicationSchema = createInsertSchema(premiumApplications).omit({
  id: true,
  applicationDate: true,
  approvedDate: true,
});

export const insertStoreSchema = createInsertSchema(stores).omit({
  id: true,
  createdAt: true,
  isNew: true,
});

export const insertDiscountSchema = createInsertSchema(discounts).omit({
  id: true,
  createdAt: true,
  likes: true,
  comments: true,
  expiresAt: true,
});

export const insertFeaturedDiscountSchema = createInsertSchema(featuredDiscounts).omit({
  id: true,
  createdAt: true,
  active: true,
});

export const insertSavedDiscountSchema = createInsertSchema(savedDiscounts).omit({
  id: true,
  createdAt: true,
});

export const insertKeywordAlertSchema = createInsertSchema(keywordAlerts).omit({
  id: true,
  createdAt: true,
  isActive: true,
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
  likes: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  isRead: true,
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBannerSchema = createInsertSchema(banners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFollowSchema = createInsertSchema(follows).omit({
  id: true,
  createdAt: true,
});

export const insertSearchTermSchema = createInsertSchema(searchTerms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  clickCount: true,
});

export const insertSupportMessageSchema = createInsertSchema(supportMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  priority: true,
  adminResponse: true,
  adminId: true,
  respondedAt: true,
});

// Define types for the schemas
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type PremiumApplication = typeof premiumApplications.$inferSelect;
export type InsertPremiumApplication = z.infer<typeof insertPremiumApplicationSchema>;

export type Store = typeof stores.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;

export type Discount = typeof discounts.$inferSelect;
export type InsertDiscount = z.infer<typeof insertDiscountSchema>;

export type FeaturedDiscount = typeof featuredDiscounts.$inferSelect;
export type InsertFeaturedDiscount = z.infer<typeof insertFeaturedDiscountSchema>;

export type SavedDiscount = typeof savedDiscounts.$inferSelect;
export type InsertSavedDiscount = z.infer<typeof insertSavedDiscountSchema>;

export type KeywordAlert = typeof keywordAlerts.$inferSelect;
export type InsertKeywordAlert = z.infer<typeof insertKeywordAlertSchema>;

export type Comment = typeof comments.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;

export type Banner = typeof banners.$inferSelect;
export type InsertBanner = z.infer<typeof insertBannerSchema>;

export type Follow = typeof follows.$inferSelect;
export type InsertFollow = z.infer<typeof insertFollowSchema>;

export type SearchTerm = typeof searchTerms.$inferSelect;
export type InsertSearchTerm = z.infer<typeof insertSearchTermSchema>;

export type SupportMessage = typeof supportMessages.$inferSelect;
export type InsertSupportMessage = z.infer<typeof insertSupportMessageSchema>;
