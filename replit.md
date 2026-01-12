# CLIPIT - Discount Information Sharing Platform

## Overview
CLIPIT is a location-based discount information sharing platform designed to help users discover and share real-time discount deals. The platform enables discount posting, provides real-time notifications, supports keyword-based searches, and allows map-based exploration of nearby deals. The project aims to capture the market for localized discount discovery with a user-friendly mobile-first approach.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Mobile-First Design**: Fixed 375px width across all screen sizes and orientations for a consistent mobile experience.
- **Styling**: Tailwind CSS with shadcn/ui components for a modern, responsive interface.
- **Visual Design**: Redesigned login/signup pages with a premium dark gradient background and clean white cards. Enhanced product detail pages with balanced hierarchy and prominent call-to-action buttons.
- **Interactive Elements**: Touch swipe functionality for category navigation, dynamic loading indicators, and smooth animations.
- **PWA Features**: Offline functionality, caching, and push notification support for a native app-like experience.

### Technical Implementations
- **Frontend**: React 18 with TypeScript, Wouter for routing, Tanstack React Query for state management, and Vite for building.
- **Backend**: Node.js with Express.js, TypeScript, and RESTful API endpoints.
- **Authentication**: Session-based authentication supporting username/password, Kakao Login, and Google OAuth.
- **Discount Management**: Features for posting discounts with image uploads (up to 3 images for premium users), category organization, real-time status updates, and expiration management.
- **Location Services**: Google Maps integration for displaying deals, distance calculation, and location-based filtering with Haversine distance.
- **Notification System**: Keyword-based alerts and real-time notifications.
- **Payment Integration**: PayPal integration for membership upgrades (planned).
- **Image Handling**: Multer for file uploads, with client-side image optimization (resizing, compression) and validation.
- **Search**: Comprehensive search modal with text search, category filtering, and sorting options (latest, popular, price).
- **Admin Features**: Banner management with image uploads, system settings, and analytics dashboard.

### System Design Choices
- **Data Flow**: Optimized for real-time updates using Firestore listeners and React Query for efficient data fetching and caching.
- **Membership Tiers**: Differentiated features for Free, Premium, and Business users, including image upload limits and access to premium content.
- **Performance**: Optimized Google OAuth, splash screen display, and data retrieval to ensure fast user experience.
- **Error Handling**: Robust client-side and server-side validation, user-friendly error messages, and proper logging.
- **Security**: Bcryptjs for password hashing, authentication middleware, and product ownership controls.

## External Dependencies

- **Firebase**: Real-time database (Firestore) and authentication.
- **Google Maps API**: Location services, map display, and geolocation.
- **Kakao Login**: User authentication.
- **Google OAuth**: User authentication.
- **Neon Database**: PostgreSQL hosting.
- **PayPal SDK**: Payment processing.
- **SendGrid**: Email notifications.
- **@tanstack/react-query**: Data fetching and caching.
- **drizzle-orm**: Database ORM.
- **@radix-ui**: UI component primitives.
- **wouter**: Lightweight routing.
- **zod**: Schema validation.
- **multer**: File upload handling.