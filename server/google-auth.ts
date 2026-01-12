import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import type { Express } from 'express';
import { storage } from './storage';

export function setupGoogleAuth(app: Express) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.warn('[Auth] Google OAuth credentials not found, skipping Google authentication setup');
    return;
  }



  // Configure Google OAuth strategy
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}/api/auth/google/callback`
  },
  async (accessToken, refreshToken, profile, done) => {
    const startTime = Date.now();
    try {
      const email = profile.emails?.[0]?.value || '';
      if (!email) {
        return done(new Error('No email provided by Google'), false);
      }

      // 병렬로 사용자 검색 및 기본 데이터 준비
      const [existingUser] = await Promise.all([
        storage.getUserByEmail(email).catch(() => undefined) // 에러시 undefined 반환
      ]);
      
      let user = existingUser;
      
      if (!user) {
        // 최소한의 데이터로 빠른 사용자 생성
        const userData = {
          username: profile.displayName?.slice(0, 50) || email.split('@')[0] || `user${Date.now()}`,
          email: email,
          password: '', 
          profileImage: profile.photos?.[0]?.value || null,
          membershipType: 'FREE',
          googleId: profile.id
        };
        
        user = await storage.createUser(userData);
      }
      
      const duration = Date.now() - startTime;
      console.log(`[Google OAuth] Completed in ${duration}ms`);
      return done(null, user);
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[Google OAuth] Failed after ${duration}ms:`, error);
      return done(error, false);
    }
  }));

  // Google OAuth routes
  app.get('/api/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  app.get('/api/auth/google/callback',
    (req, res, next) => {
      const callbackStart = Date.now();
      passport.authenticate('google', { 
        failureRedirect: '/signup?error=auth_failed'
      }, (err, user, info) => {
        if (err || !user) {
          console.log(`[Google OAuth] Failed in ${Date.now() - callbackStart}ms`);
          return res.redirect('/signup?error=auth_failed');
        }
        
        req.logIn(user, (err) => {
          if (err) {
            console.log(`[Google OAuth] Login failed in ${Date.now() - callbackStart}ms`);
            return res.redirect('/signup?error=login_failed');
          }
          
          console.log(`[Google OAuth] Success in ${Date.now() - callbackStart}ms`);
          // 캐시 무효화 헤더 추가로 빠른 로딩
          res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
          return res.redirect('/');
        });
      })(req, res, next);
    }
  );
}