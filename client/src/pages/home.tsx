import { useState, useEffect, useMemo } from 'react';
import { Link } from 'wouter';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, HeartCrack, MessageSquare, User, Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import Header from '@/components/header';
import NotificationBanner from '@/components/notification-banner';
import AdvertisementBanner from '@/components/advertisement-banner';
import DiscountCarousel from '@/components/discount-carousel';
import CategoryIconGrid from '@/components/category-icon-grid';
import HotDealsSection from '@/components/hot-deals-section';
import NewStoresSection from '@/components/new-stores-section';
import UserSharedDealsSection from '@/components/user-shared-deals-section';
import BottomNavigation from '@/components/bottom-navigation';
import UploadModal from '@/components/upload-modal';
import ScrollToTopButton from '@/components/scroll-to-top-button';
import CategoryNotice from '@/components/category-notice';
import { useDiscounts } from '@/hooks/use-discounts';
import { useStores } from '@/hooks/use-stores';
import { useRealtimeData } from '@/hooks/use-realtime-data';
import { useFirebaseData } from '@/hooks/use-firebase-data';
import { testFirebaseWrite, testFirebaseRules } from '@/utils/firebase-test';
import { getAllProductsFromAPI, saveProductsToFirebase } from '@/utils/save-products-to-firebase';
import { useQuery } from '@tanstack/react-query';

// 시간 포맷 함수
const formatTimeAgo = (date: Date) => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  return `${days}일 전`;
};

export default function Home() {
  const [showBanner, setShowBanner] = useState(true);
  const [showCategories, setShowCategories] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [savedItems, setSavedItems] = useState<Record<number, boolean>>({});
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({ lat: 37.5665, lng: 126.9780 });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [startY, setStartY] = useState(0);
  const { toast } = useToast();

  // 사용자의 실제 위치 가져오기
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
        },
        (error) => {
          console.warn('위치 접근 실패:', error);
          // 위치 접근 실패 시 서울 기본값 사용
          setUserLocation({ lat: 37.5665, lng: 126.9780 });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    } else {
      // Geolocation API 미지원 시 서울 기본값 사용
      setUserLocation({ lat: 37.5665, lng: 126.9780 });
    }
  }, []);
  
  // 실시간 데이터 동기화 설정 (폴링 방식)
  const realtimeEndpoints = useMemo(() => [
    '/api/discounts/hot', 
    '/api/discounts/premium', 
    '/api/discounts/community', 
    '/api/stores/new'
  ], []);
  
  const { isConnected: isPollingConnected, lastUpdate, refreshData } = useRealtimeData({
    enabled: false, // 자동 폴링 비활성화
    endpoints: realtimeEndpoints
  });

  // Firebase 데이터 관리 (초기 로드 + 수동 새로고침)
  const { isConnected: isFirestoreConnected, error: firestoreError, refreshFirestore, loadInitialData } = useFirebaseData({
    enabled: true,
    collections: ['Deals']
  });
  
  const { hotDeals, premiumDeals, featuredDiscounts, userDeals, isLoading: isLoadingDiscounts } = useDiscounts();
  const { newStores, isLoading: isLoadingStores } = useStores();
  
  // 위치 기반 근처 상품 가져오기 (거리순 정렬)
  const { data: nearbyDeals, isLoading: isLoadingNearby } = useQuery({
    queryKey: ['/api/discounts/nearby', userLocation.lat, userLocation.lng, 10, 'distance'],
    queryFn: () => 
      fetch(`/api/discounts/nearby?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=10&sortBy=distance`)
        .then(res => res.json()),
    enabled: !!userLocation,
  });
  
  // 현재 사용자 정보 조회 (관리자 확인용)
  const { data: userProfile } = useQuery<{ id: number; username: string; profileImage?: string }>({
    queryKey: ['/api/user/profile'],
    retry: false, // 사용자가 로그인하지 않은 경우 재시도하지 않음
  });
  
  // 관리자 여부 확인 (ID가 1, 4, 또는 5인 경우)
  const isAdmin = userProfile?.id === 1 || userProfile?.id === 4 || userProfile?.id === 5;

  // Save/Unsave discount API
  const saveDiscount = useMutation({
    mutationFn: async (discountId: number) => {
      if (savedItems[discountId]) {
        return apiRequest('DELETE', `/api/user/unsave-discount/${discountId}`);
      } else {
        return apiRequest('POST', '/api/user/save-discount', { discountId });
      }
    },
    onSuccess: (data, discountId) => {
      setSavedItems(prev => ({
        ...prev,
        [discountId]: !prev[discountId]
      }));
      toast({
        title: savedItems[discountId] ? "CLIP 해제" : "CLIP 저장",
        description: savedItems[discountId] ? "나의CLIP에서 제거되었습니다." : "나의CLIP에 저장되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "저장 실패",
        description: "다시 시도해주세요.",
        variant: "destructive",
      });
    },
  });

  const handleClipSave = (e: React.MouseEvent, discountId: number) => {
    e.preventDefault();
    e.stopPropagation();
    saveDiscount.mutate(discountId);
  };

  // Firebase 초기 데이터 로드
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Pull-to-refresh 구현
  const handleRefresh = async () => {
    console.log('[App] 수동 새로고침 시작');
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshData(), // 기존 폴링 데이터 새로고침
        refreshFirestore() // Firebase 데이터 새로고침
      ]);
      console.log('[App] 수동 새로고침 완료');
      toast({
        title: "새로고침 완료",
        description: "최신 데이터를 불러왔습니다.",
      });
    } catch (error) {
      console.error('[App] 새로고침 실패:', error);
      toast({
        title: "새로고침 실패",
        description: "다시 시도해주세요.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  };

  // 터치 이벤트 핸들러
  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      setStartY(e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (window.scrollY === 0 && startY > 0) {
      const currentY = e.touches[0].clientY;
      const pullDistance = Math.max(0, currentY - startY);
      setPullDistance(Math.min(pullDistance, 100)); // 최대 100px까지만
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance > 50 && !isRefreshing) {
      handleRefresh();
    } else {
      setPullDistance(0);
    }
    setStartY(0);
  };

  // 상품을 Firebase에 저장하는 함수
  const handleSaveProductsToFirebase = async () => {
    try {
      console.log('[Firebase] 현재 상품들을 Firebase에 저장 시작');
      
      // 현재 앱의 모든 상품 가져오기
      const products = await getAllProductsFromAPI();
      
      if (products.length === 0) {
        console.log('[Firebase] 저장할 상품이 없습니다');
        return;
      }

      // Firebase에 저장
      const result = await saveProductsToFirebase(products);
      
      console.log('[Firebase] 저장 결과:', result);
      
      // 저장 후 Firebase 데이터 새로고침
      await refreshFirestore();
      
    } catch (error: any) {
      console.error('[Firebase] 상품 저장 중 오류:', error);
    }
  };

  return (
    <div 
      className="min-h-screen bg-neutral-50 pb-16 mobile-scroll-smooth"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh 표시 */}
      {pullDistance > 0 && (
        <div 
          className="fixed top-0 left-0 right-0 bg-blue-500 text-white text-center py-2 transition-all duration-300 z-50"
          style={{ 
            transform: `translateY(${Math.min(pullDistance - 50, 0)}px)`,
            opacity: pullDistance > 30 ? 1 : pullDistance / 30
          }}
        >
          {isRefreshing ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              새로고침 중...
            </div>
          ) : pullDistance > 50 ? (
            "손을 놓으면 새로고침됩니다"
          ) : (
            "아래로 당겨서 새로고침"
          )}
        </div>
      )}
      
      <Header onMoreCategoriesClick={() => setShowCategories(!showCategories)} />
      
      {/* 실시간 연결 상태 표시 (관리자 전용) */}
      {isAdmin && (isPollingConnected || isFirestoreConnected) && (
        <div className="fixed top-20 right-4 z-50 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          {isFirestoreConnected ? '🔥 실시간 연결됨' : '📱 자동 새로고침'}
        </div>
      )}
      
      {/* Firestore 연결 오류 표시 (관리자 전용) */}
      {isAdmin && firestoreError && (
        <div className="fixed top-32 right-4 z-50 bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-medium">
          폴링 모드
        </div>
      )}

      {/* Firebase 테스트 버튼 (관리자 전용) */}
      {isAdmin && (
        <div className="fixed top-44 right-4 z-50 flex flex-col gap-2">
          <button
            onClick={async () => {
              console.log('[Firebase Test] Deals 컬렉션 쓰기 테스트 시작');
              const result = await testFirebaseWrite();
              console.log('[Firebase Test] 결과:', result);
            }}
            className="bg-blue-500 text-white px-2 py-1 rounded text-xs font-medium"
          >
            Firebase 테스트
          </button>
          <button
            onClick={async () => {
              console.log('[Firebase Rules Test] Deals 데이터 확인 시작');
              await testFirebaseRules();
            }}
            className="bg-purple-500 text-white px-2 py-1 rounded text-xs font-medium"
          >
            Deals 확인
          </button>
          <button
            onClick={handleRefresh}
            className="bg-green-500 text-white px-2 py-1 rounded text-xs font-medium"
          >
            수동 새로고침
          </button>
          <button
            onClick={handleSaveProductsToFirebase}
            className="bg-orange-500 text-white px-2 py-1 rounded text-xs font-medium"
          >
            상품→Firebase
          </button>
        </div>
      )}
      
      <main className="pt-24 sm:pt-28 pb-20 px-0 sm:px-0 mobile-content">
        <div className="px-3 sm:px-4">
          {showBanner && <NotificationBanner onClose={() => setShowBanner(false)} />}
        </div>
        
        <div className="mb-2">
          <AdvertisementBanner />
        </div>
        
        {showCategories && (
          <div className="mb-3 px-3 sm:px-4">
            <div className="mb-3 sm:mb-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1 sm:mb-2">🛍️ 카테고리별 특가</h2>
              <p className="text-gray-600 text-sm sm:text-base font-medium">지금 가장 핫한 할인을 찾아보세요!</p>
            </div>
            <CategoryIconGrid />
          </div>
        )}
        
        <DiscountCarousel 
          featuredDiscounts={featuredDiscounts} 
          isLoading={isLoadingDiscounts} 
        />
        
        <HotDealsSection 
          hotDeals={hotDeals} 
          isLoading={isLoadingDiscounts}
          title="🔥 오늘의 핫딜"
          subtitle="급상승 인기템 – 지금 가장 뜨거운 그 제품!"
          showTitle={true}
          moreLink=""
        />
        
        {/* 프리미엄 특가존 */}
        <HotDealsSection 
          hotDeals={premiumDeals} 
          isLoading={isLoadingDiscounts}
          title="💎 프리미엄 특가존"
          subtitle="핫딜 터졌다! 놓치면 품절각🔥"
          moreLink=""
        />
        
        <NewStoresSection 
          newStores={newStores} 
          isLoading={isLoadingStores} 
        />
        
        {/* 실시간 핫한 할인 섹션 - 커뮤니티 스타일 - Mobile Optimized */}
        <div className="mb-4 sm:mb-6 px-3 sm:px-4">
          <div className="mb-3 sm:mb-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-1">⚡ 실시간 인기 득템</h2>
            <p className="text-xs sm:text-sm text-gray-600 font-medium">타이밍이 생명! 실시간 인기템 득템 찬스</p>
          </div>
          <div className="space-y-0">
            {isLoadingDiscounts ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="bg-white shadow-sm border border-gray-100 p-2">
                  <div className="flex items-center mb-2">
                    <div className="w-5 h-5 bg-gray-200 rounded-full mr-2 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                  </div>
                  <div className="flex space-x-3">
                    <div className="w-16 h-16 bg-gray-200 rounded-md animate-pulse"></div>
                    <div className="flex-1 flex flex-col">
                      <div className="h-4 bg-gray-200 rounded w-full mb-1 animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4 mb-1 animate-pulse"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3 mb-1 animate-pulse"></div>
                      <div className="flex items-center justify-between mt-auto">
                        <div className="h-3 bg-gray-200 rounded w-16 animate-pulse"></div>
                        <div className="flex space-x-1">
                          <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
                          <div className="h-6 bg-gray-200 rounded w-12 animate-pulse"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : userDeals && userDeals.length > 0 ? (
              userDeals.slice(0, 5).map((deal, index) => (
                <Link key={deal.id} href={`/discount/${deal.id}`}>
                  <div className="bg-white shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-md transition-shadow relative">
                    <div className="p-1.5">
                      {/* 사용자 정보 */}
                      <div className="flex items-center mb-2 relative">
                        <div className="w-5 h-5 bg-primary/10 rounded-full flex items-center justify-center mr-2">
                          <span className="text-primary font-medium text-xs">
                            {deal.user?.username?.charAt(0).toUpperCase() || 'U'}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-1">
                            <span className="text-xs font-medium text-gray-900">{deal.user?.username || '익명'}</span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">{formatTimeAgo(new Date(deal.createdAt))}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex space-x-2.5">
                        {/* 상품 이미지 */}
                        <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden flex-shrink-0 relative">
                          <img 
                            src={deal.imageUrl} 
                            alt="할인 상품" 
                            className={`w-full h-full object-cover ${deal.isDiscountEnded ? 'grayscale' : ''}`}
                          />
                          {deal.isDiscountEnded && (
                            <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                              <span className="bg-gray-800 text-white text-xs px-2 py-1 rounded">할인종료</span>
                            </div>
                          )}
                        </div>

                        {/* 상품 정보 */}
                        <div className="flex-1 min-w-0 flex flex-col">
                          {/* 상품명 - 충분한 높이로 텍스트 잘림 방지 */}
                          {deal.title && (
                            <h3 className="font-bold text-gray-900 text-sm line-clamp-1 mb-1 h-5 flex items-center leading-none">
                              {deal.title}
                            </h3>
                          )}
                          
                          {/* 사용자 설명 */}
                          <p className="text-gray-700 text-xs line-clamp-1 mb-1">
                            {deal.content}
                          </p>

                          {/* 가격 정보 */}
                          {deal.originalPrice && deal.discountPrice && (
                            <div className="flex items-center space-x-1 mb-1">
                              <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                                {Math.round(((deal.originalPrice - deal.discountPrice) / deal.originalPrice) * 100)}%
                              </span>
                              <span className="text-xs line-through text-gray-400">
                                {deal.originalPrice.toLocaleString()}원
                              </span>
                              <span className="text-sm font-bold text-red-500">
                                {deal.discountPrice.toLocaleString()}원
                              </span>
                            </div>
                          )}

                          {/* 매장명과 상호작용 버튼들 */}
                          <div className="flex items-center justify-between mt-auto">
                            <span className="text-xs text-gray-600 bg-gray-50 px-2 py-0.5 rounded-full flex-shrink-0 mr-2">
                              {deal.storeName}
                            </span>
                            
                            <div className="flex items-center space-x-1 text-gray-600 flex-shrink-0">
                              <button className="flex items-center space-x-1 hover:text-red-500 transition-colors p-1 -m-1 active:scale-95">
                                <Heart className="w-4 h-4 fill-red-500" />
                                <span className="text-xs">{deal.likes || 0}</span>
                              </button>
                              <button className="flex items-center space-x-1 hover:text-gray-600 transition-colors p-1 -m-1 active:scale-95">
                                <HeartCrack className="w-4 h-4" />
                                <span className="text-xs">{deal.dislikes || 0}</span>
                              </button>
                              <button className="flex items-center space-x-1 text-gray-600 hover:text-blue-500 transition-colors p-1 -m-1 active:scale-95">
                                <MessageSquare className="w-4 h-4" />
                                <span className="text-xs">{deal.comments || 0}</span>
                              </button>
                              
                              <button 
                                className={`bg-white/90 text-primary font-bold text-[10px] px-1.5 py-0.5 rounded-full shadow-sm border border-primary/20 hover:bg-primary/5 hover:border-primary/30 transition-all ${savedItems[deal.id] ? 'bg-primary/10' : ''}`}
                                onClick={(e) => handleClipSave(e, deal.id)}
                                disabled={saveDiscount.isPending}
                              >
                                CLIP
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="bg-white rounded-lg p-8 text-center">
                <p className="text-gray-500">아직 공유된 할인 정보가 없습니다.</p>
              </div>
            )}
          </div>
        </div>
      </main>
      
      <BottomNavigation onUploadClick={() => setShowUploadModal(true)} />
      <ScrollToTopButton />
      
      <UploadModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)} 
      />
    </div>
  );
}