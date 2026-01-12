import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { MapPin, Navigation, Heart, Star, Clock, ArrowUp, HeartCrack, MessageSquare, User, ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import GoogleMap from '@/components/GoogleMap';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import BottomNavigation from '@/components/bottom-navigation';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import LazyImage from '@/components/LazyImage';

interface Store {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  address: string;
  distance?: number;
}

interface Discount {
  id: number;
  title: string;
  description: string;
  content?: string;
  imageUrl: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage: number;
  storeName: string;
  category: string;
  latitude: number | null;
  longitude: number | null;
  address?: string | null;
  distance?: number;
  expiresAt: string;
  createdAt: string;
  likes?: number;
  dislikes?: number;
  comments?: number;
  user?: {
    id: number;
    username: string;
    profileImage?: string;
  };
}

export default function NearbyPage() {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [shouldMoveToUserLocation, setShouldMoveToUserLocation] = useState(false);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>({
    lat: 37.5665,
    lng: 126.9780
  });
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [savedItems, setSavedItems] = useState<{ [key: number]: boolean }>({});
  const [sortBy, setSortBy] = useState<'distance' | 'popularity' | 'latest'>('distance');
  const { toast } = useToast();

  useEffect(() => {
    // 사용자의 실제 위치 가져오기
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);
          setMapCenter(location);
        },
        (error) => {
          console.error('위치 정보를 가져올 수 없습니다:', error);
          // 위치 허용 안하면 서울 시청을 기본값으로 사용
          const defaultLocation = { lat: 37.5665, lng: 126.9780 };
          setUserLocation(defaultLocation);
          setMapCenter(defaultLocation);
        }
      );
    } else {
      // GPS 지원 안하면 서울 시청을 기본값으로 사용
      const defaultLocation = { lat: 37.5665, lng: 126.9780 };
      setUserLocation(defaultLocation);
      setMapCenter(defaultLocation);
    }
  }, []);

  // 스크롤 이벤트 감지
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 위치 기반 상품 가져오기 (항상 서울 좌표 사용)
  const seoulCoords = { lat: 37.5665, lng: 126.9780 };
  const { data: premiumDeals, isLoading: dealsLoading } = useQuery({
    queryKey: ['/api/discounts/nearby', seoulCoords.lat, seoulCoords.lng, sortBy],
    queryFn: () => {
      const params = new URLSearchParams({
        lat: seoulCoords.lat.toString(),
        lng: seoulCoords.lng.toString(),
        radius: '10',
        sortBy: sortBy
      });
      return fetch(`/api/discounts/nearby?${params}`).then(res => res.json());
    },
  });

  // 지도에 표시할 수 있는 상품만 필터링 (위치 정보가 있는 상품만)
  const mapVisibleDeals = premiumDeals?.filter((deal: Discount) => 
    deal.latitude && deal.longitude
  ) || [];

  // 두 좌표 간의 거리 계산 (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // 지구 반지름 (km)
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // 지도의 현재 보이는 영역 내의 상품만 필터링
  const getVisibleDeals = () => {
    if (!mapCenter || !mapVisibleDeals) return [];
    
    // 지도 중심점을 기준으로 반경 5km 내의 상품만 표시
    const radius = 5; // km
    return mapVisibleDeals.filter((deal: Discount) => {
      if (!deal.latitude || !deal.longitude) return false;
      
      const distance = calculateDistance(
        mapCenter.lat, 
        mapCenter.lng, 
        deal.latitude, 
        deal.longitude
      );
      
      return distance <= radius;
    });
  };
  
  const visibleDeals = getVisibleDeals();
  


  const { data: nearbyStores = [], isLoading: storesLoading } = useQuery({
    queryKey: ['/api/stores/new'],
    enabled: !!userLocation,
  });

  const handleLocationClick = () => {
    if (navigator.geolocation) {
      toast({
        title: "위치 요청 중",
        description: "현재 위치를 가져오고 있습니다...",
      });
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);
          // 사용자 위치 버튼 클릭 시 지도 중심점과 상품 목록 즉시 업데이트
          setMapCenter(location);
          setShouldMoveToUserLocation(true);
          // 플래그 리셋
          setTimeout(() => setShouldMoveToUserLocation(false), 1000);
          toast({
            title: "위치 업데이트 완료",
            description: "현재 위치가 업데이트되었습니다.",
          });
        },
        (error) => {
          console.error('위치 정보를 가져올 수 없습니다:', error);
          toast({
            title: "위치 오류",
            description: "위치 정보를 가져올 수 없습니다. 브라우저 설정을 확인해주세요.",
            variant: "destructive",
          });
          // 기본 위치로 설정
          const defaultLocation = { lat: 37.5665, lng: 126.9780 };
          setUserLocation(defaultLocation);
          setMapCenter(defaultLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      toast({
        title: "GPS 미지원",
        description: "이 브라우저는 위치 서비스를 지원하지 않습니다.",
        variant: "destructive",
      });
    }
  };

  // 지도 드래그 완료 시에만 상품 목록 업데이트 (지도 위치는 변경하지 않음)
  const handleMapCenterChange = (center: { lat: number; lng: number }) => {
    // 사용자가 드래그한 새로운 위치의 상품만 가져오기 (지도 자체는 이동하지 않음)
    console.log('사용자 드래그 완료, 새 위치 상품 검색:', center);
    setMapCenter(center);
  };

  // 지도 마커 클릭 핸들러 (상세페이지로 이동)
  const handleMarkerClick = (dealId: number) => {
    window.location.href = `/product/${dealId}`;
  };

  // 상품 저장 기능
  const saveDiscount = useMutation({
    mutationFn: async (discountId: number) => {
      const response = await fetch(`/api/discounts/${discountId}/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to save discount');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "저장 완료",
        description: "할인 정보가 저장되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/discounts/saved'] });
    },
    onError: () => {
      toast({
        title: "저장 실패",
        description: "할인 정보 저장에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleClipSave = (e: React.MouseEvent, discountId: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (savedItems[discountId]) {
      toast({
        title: "이미 저장됨",
        description: "이미 저장된 할인 정보입니다.",
      });
      return;
    }
    
    saveDiscount.mutate(discountId);
    setSavedItems(prev => ({ ...prev, [discountId]: true }));
  };

  // 시간 표시 함수들
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) {
      return `${minutes}분 전`;
    } else if (hours < 24) {
      return `${hours}시간 전`;
    } else {
      return `${days}일 전`;
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString();
  };

  const calculateTimeLeft = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    
    if (diff <= 0) return '마감';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
      return `${days}일 남음`;
    } else if (hours > 0) {
      return `${hours}시간 남음`;
    } else {
      return '곧 마감';
    }
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-30">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.history.back()}
                className="p-1 mr-1"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <MapPin className="w-6 h-6 text-primary" />
              <h1 className="text-lg font-bold text-gray-900">근처 프리미엄 할인</h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLocationClick}
              className="flex items-center space-x-1"
            >
              <Navigation className="w-4 h-4" />
              <span>현재 위치</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Map Section - 완전 고정 */}
      <div className="bg-white border-b fixed top-20 left-0 right-0 z-10">
        <div className="max-w-md mx-auto">
          <div className="h-48 bg-gray-200 relative overflow-hidden">
            {mapCenter ? (
              <div className="absolute inset-0 w-full h-full">
                <GoogleMap
                  center={userLocation || mapCenter}
                  stores={[]}
                  deals={visibleDeals || []}
                  userLocation={userLocation}
                  className="absolute inset-0"
                  showZoomControls={true}
                  onCenterChange={handleMapCenterChange}
                  onMarkerClick={handleMarkerClick}
                  moveToUserLocation={shouldMoveToUserLocation}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">위치 정보를 가져오는 중...</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Premium Deals Section Header */}
      <div className="bg-white border-b" style={{ marginTop: '272px' }}>
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-bold text-gray-900">근처 할인 상품</h2>
            <span className="text-sm text-gray-500">
              {premiumDeals ? `${premiumDeals.length}개` : ''}
            </span>
          </div>
          <p className="text-sm text-gray-600 mb-3">
            주소 등록된 프리미엄 광고만 지도에 표시됩니다 📍
          </p>
          
          {/* 정렬 옵션 */}
          <div className="flex space-x-2">
            <Button
              variant={sortBy === 'distance' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('distance')}
              className="text-xs px-3 py-1"
            >
              거리순
            </Button>
            <Button
              variant={sortBy === 'popularity' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('popularity')}
              className="text-xs px-3 py-1"
            >
              인기순
            </Button>
            <Button
              variant={sortBy === 'latest' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('latest')}
              className="text-xs px-3 py-1"
            >
              최신순
            </Button>
          </div>
        </div>
      </div>

      {/* Premium Deals List - Home Page Format */}
      <div className="max-w-md mx-auto">
        {dealsLoading ? (
          <div className="space-y-4 p-4">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-lg p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Skeleton className="w-6 h-6 rounded-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="flex space-x-2.5">
                  <Skeleton className="w-20 h-20 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <div className="flex justify-between items-center">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-6 w-12" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : mapVisibleDeals && mapVisibleDeals.length > 0 ? (
          <div className="grid grid-cols-1 gap-1 p-1">
            {visibleDeals.map((deal: Discount) => (
              <Link key={deal.id} href={`/product/${deal.id}`}>
                <div className="bg-white shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-md transition-shadow relative">
                  <div className="p-1.5">
                    {/* 사용자 정보 */}
                    <div className="flex items-center mb-2 relative">
                      <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center mr-2">
                        <User className="w-3 h-3 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-1">
                          <span className="text-xs font-medium text-gray-900">
                            {deal.user?.username || '프리미엄 멤버'}
                          </span>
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
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* 상품 정보 */}
                      <div className="flex-1 min-w-0 flex flex-col">
                        {/* 상품명 */}
                        {deal.title && (
                          <h3 className="font-bold text-gray-900 text-sm line-clamp-1 mb-1">
                            {deal.title}
                          </h3>
                        )}
                        
                        {/* 사용자 설명 */}
                        <p className="text-gray-700 text-xs line-clamp-1 mb-1">
                          {deal.description}
                        </p>

                        {/* 가격 정보 */}
                        {deal.originalPrice && deal.discountPrice && (
                          <div className="flex items-center space-x-1 mb-1">
                            <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                              -{Math.round(((deal.originalPrice - deal.discountPrice) / deal.originalPrice) * 100)}%
                            </span>
                            <span className="text-xs line-through text-gray-400">
                              {deal.originalPrice.toLocaleString()}원
                            </span>
                            <span className="text-sm font-bold text-red-500">
                              {deal.discountPrice.toLocaleString()}원
                            </span>
                          </div>
                        )}

                        {/* 주소 정보 (주소가 있는 경우만 표시) */}
                        {deal.address && (
                          <div className="flex items-center mb-1">
                            <MapPin className="w-3 h-3 text-green-600 mr-1" />
                            <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full font-medium">
                              주소 등록됨
                            </span>
                          </div>
                        )}

                        {/* 매장명과 상호작용 버튼들 */}
                        <div className="flex items-center justify-between mt-auto">
                          <span className="text-xs text-gray-600 bg-gray-50 px-2 py-0.5 rounded-full">
                            {deal.storeName}
                          </span>
                          
                          <div className="flex items-center space-x-3 text-gray-600">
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
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-8 h-8 text-purple-500" />
            </div>
            <p className="text-gray-500 mb-2">근처에 프리미엄 할인 상품이 없습니다</p>
            <p className="text-sm text-gray-400">다른 지역을 확인하거나 나중에 다시 시도해보세요</p>
          </div>
        )}
      </div>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <Button
          onClick={scrollToTop}
          className="fixed bottom-24 right-4 z-50 w-12 h-12 rounded-full bg-primary hover:bg-primary/90 shadow-lg"
          size="icon"
        >
          <ArrowUp className="w-5 h-5 text-white" />
        </Button>
      )}

      <BottomNavigation />
    </div>
  );
}