import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import SplashScreen from "@/components/splash-screen";
import { LoadingOverlay } from "@/components/loading-overlay";

import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Nearby from "@/pages/nearby";

import Notifications from "@/pages/notifications";
import Profile from "@/pages/profile";
import Membership from "@/pages/membership";
import Signup from "@/pages/signup";

import Register from "@/pages/register";
import Category from "@/pages/category";
import Categories from "@/pages/categories";
import DiscountDetail from "@/pages/discount-detail";
import Terms from "@/pages/terms";
import Admin from "@/pages/admin";
import PremiumDeals from "@/pages/premium-deals";
import CustomerSupport from "@/pages/customer-support";
import MapPage from "@/pages/map";
import MyClips from "@/pages/my-clips";
import SearchPage from "@/pages/search";

function Router() {
  return (
    <div className="app-container flex flex-col h-full w-full bg-white relative">
      <div className="flex-1 overflow-y-auto smooth-scroll">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/nearby" component={Nearby} />

          <Route path="/notifications" component={Notifications} />
          <Route path="/profile" component={Profile} />
          <Route path="/my-clips" component={MyClips} />
          <Route path="/membership" component={Membership} />
          <Route path="/signup" component={Signup} />
          <Route path="/login" component={Signup} />
          <Route path="/register" component={Register} />
          <Route path="/categories" component={Categories} />
          <Route path="/category/:slug" component={Category} />
          <Route path="/discount/:id" component={DiscountDetail} />
          <Route path="/discounts/:id" component={DiscountDetail} />
          <Route path="/product/:id" component={DiscountDetail} />
          <Route path="/terms" component={Terms} />
          <Route path="/admin" component={Admin} />
          <Route path="/premium-deals" component={PremiumDeals} />
          <Route path="/customer-support" component={CustomerSupport} />
          <Route path="/map" component={MapPage} />
          <Route path="/search" component={SearchPage} />
          {/* Fallback to 404 */}
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    // 앱 첫 실행시에만 스플래시 스크린 표시
    const hasShownInitialSplash = sessionStorage.getItem('hasShownInitialSplash');
    return !hasShownInitialSplash;
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  // 에러 처리
  useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      console.error('[Web App] JavaScript Error:', error);
      setHasError(true);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('[Web App] Unhandled Promise Rejection:', event.reason);
      setHasError(true);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // 웹 앱 초기화 및 기본 기능 설정
  useEffect(() => {
    // 온라인/오프라인 상태 감지
    const handleOnline = () => {
      setIsOnline(true);
      queryClient.invalidateQueries();
    };

    const handleOffline = () => setIsOnline(false);

    // 백그라운드에서 포그라운드로 돌아올 때 데이터 새로고침
    const handleVisibilityChange = () => {
      if (!document.hidden && isOnline) {
        // 앱이 포그라운드로 돌아올 때 캐시 무효화 및 새로고침
        queryClient.invalidateQueries();
      }
    };

    // 브라우저 메시지 처리
    const handleMessage = (event: MessageEvent) => {
      console.log('[Web App] 메시지 수신:', event.data);
    };

    // 페이지 생명주기 이벤트 처리
    const handlePageShow = () => {
      if (isOnline) {
        queryClient.invalidateQueries();
      }
    };

    const handlePageHide = () => {
      console.log('[Web App] 페이지가 숨겨짐');
    };

    // 이벤트 리스너 등록
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('message', handleMessage);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageHide);

    // 웹 앱 초기화 로깅
    console.log('[Web App] 애플리케이션 초기화 완료');

    // 웹 앱 최적화 설정
    console.log('[Web App] 웹 애플리케이션으로 실행 중');
    document.body.classList.add('web-app-mode');

    // 환경 감지 및 일관성 보장
    const detectEnvironment = () => {
      const isInIframe = window !== window.top;
      const isNewTab = !isInIframe && window.location !== window.parent.location;
      
      if (isInIframe) {
        document.body.classList.add('iframe-mode');
        console.log('[Environment] iframe 환경에서 실행 중');
      } else {
        document.body.classList.add('standalone-tab');
        console.log('[Environment] 새 탭에서 실행 중');
      }
      
      // 뷰포트 크기 강제 설정
      const setViewportConsistency = () => {
        const viewport = document.querySelector('meta[name="viewport"]');
        if (viewport) {
          viewport.setAttribute('content', 
            'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, shrink-to-fit=no'
          );
        }
      };
      
      setViewportConsistency();
    };

    detectEnvironment();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isOnline]);

  // 앱 업데이트 처리
  const handleAppUpdate = () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(registration => {
          registration.unregister();
        });
        window.location.reload();
      });
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen w-full bg-gray-50 safe-area-top safe-area-bottom">
          <Toaster />
          
          {/* 앱 업데이트 알림 */}
          {updateAvailable && (
            <div className="fixed top-0 left-0 right-0 bg-blue-600 text-white py-2 px-3 text-center z-50">
              <div className="flex items-center justify-center gap-2">
                <span className="text-sm">새 버전이 사용 가능합니다.</span>
                <button 
                  onClick={handleAppUpdate}
                  className="underline text-sm font-medium"
                >
                  지금 업데이트
                </button>
              </div>
            </div>
          )}

          {hasError ? (
            <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
              <h1 className="text-2xl font-bold text-gray-900 mb-4">앱 로딩 중 오류가 발생했습니다</h1>
              <p className="text-gray-600 mb-6">페이지를 새로고침하여 다시 시도해주세요.</p>
              <button 
                onClick={() => window.location.reload()}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
              >
                새로고침
              </button>
            </div>
          ) : showSplash ? (
            <SplashScreen onFinish={() => {
              sessionStorage.setItem('hasShownInitialSplash', 'true');
              setShowSplash(false);
            }} />
          ) : (
            <Router />
          )}
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
