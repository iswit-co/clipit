import { useState, useEffect } from 'react';
import { Link } from 'wouter';
import GoogleMap from '@/components/GoogleMap';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowRight, Store, Plus, Minus, MapPin, Navigation } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToKm } from '@/lib/utils';

export interface NewStore {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  distance: number;
  address: string;
  openingEvent?: string;
}

interface NewStoresSectionProps {
  newStores: NewStore[] | undefined;
  isLoading: boolean;
}

export default function NewStoresSection({ newStores, isLoading }: NewStoresSectionProps) {
  const [selectedStore, setSelectedStore] = useState<NewStore | null>(null);
  const [mapZoom, setMapZoom] = useState(14);
  // 사용자 위치 상태 (초기값 null로 설정)
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [actualUserLocation, setActualUserLocation] = useState<{ lat: number, lng: number } | null>(null);

  // 위치가 있는 프리미엄 상품 가져오기 (인기순 정렬)
  const { data: premiumDeals, isLoading: isLoadingNearby } = useQuery({
    queryKey: ['/api/discounts/premium'],
    queryFn: () => 
      fetch('/api/discounts/premium')
        .then(res => res.json()),
  });

  // 위치가 있는 프리미엄 상품만 필터링하고 인기순 정렬
  const nearbyPremiumDeals = premiumDeals?.filter((deal: any) => 
    deal.latitude && deal.longitude
  ).sort((a: any, b: any) => (b.likes || 0) - (a.likes || 0));
  
  useEffect(() => {
    // 사용자의 실제 위치 가져오기
    console.log('위치 권한 요청 시작...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log('사용자 위치 성공:', latitude, longitude);
          setUserLocation({ lat: latitude, lng: longitude });
          setActualUserLocation({ lat: latitude, lng: longitude });
        },
        (error) => {
          console.warn('위치 접근 실패:', error.code, error.message);
          // 위치 접근 실패 시 서울 기본값 사용
          setUserLocation({ lat: 37.5665, lng: 126.9780 });
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 600000 }
      );
    } else {
      console.warn('Geolocation API 미지원');
      // Geolocation API 미지원 시 서울 기본값 사용
      setUserLocation({ lat: 37.5665, lng: 126.9780 });
    }
  }, []);

  // 사용자의 실제 위치 가져오기 (내 위치 보기 버튼용)
  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userPos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setActualUserLocation(userPos);
          setUserLocation(userPos);
          setMapZoom(16); // 사용자 위치로 확대
        },
        (error) => {
          console.error('위치 정보를 가져올 수 없습니다:', error);
          alert('위치 정보를 가져올 수 없습니다. 설정에서 위치 접근을 허용해주세요.');
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      alert('이 브라우저에서는 위치 서비스를 지원하지 않습니다.');
    }
  };
  
  const handleStoreClick = (store: NewStore) => {
    setSelectedStore(store);
  };
  
  // 지도 중심점 설정 - 사용자 위치 우선, 없으면 서울 기본값
  const centerLocation = selectedStore 
    ? { lat: selectedStore.latitude, lng: selectedStore.longitude }
    : userLocation || { lat: 37.5665, lng: 126.9780 };
  
  return (
    <div className="mb-6 relative">
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 mb-1">📍 내주변 핫딜</h2>
            <p className="text-sm text-gray-600 font-medium">지금바로! 내주변 득템찬스!</p>
          </div>
          <Link href="/nearby">
            <div className="inline-flex items-center text-primary text-sm font-semibold cursor-pointer hover:text-primary/80">
              주변 매장 더보기
              <ArrowRight className="ml-1 h-4 w-4" />
            </div>
          </Link>
        </div>
      </div>
      
      {/* Google Maps */}
      <div className="h-48 rounded-lg relative mb-3 overflow-hidden">
        <GoogleMap
          center={centerLocation}
          zoom={mapZoom}
          deals={nearbyPremiumDeals}
          onMarkerClick={(dealId) => {
            // Navigate to product detail page
            window.location.href = `/product/${dealId}`;
          }}
          className="w-full h-full rounded-lg"
          showZoomControls={true}
        />
        
        {/* Map controls */}
        <div className="absolute right-2 top-2 flex flex-col space-y-2 z-10">
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full bg-white text-gray-700 shadow-md hover:bg-gray-100"
            onClick={() => setMapZoom(Math.min(mapZoom + 1, 20))}
          >
            <Plus size={18} />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full bg-white text-gray-700 shadow-md hover:bg-gray-100"
            onClick={() => setMapZoom(Math.max(mapZoom - 1, 10))}
          >
            <Minus size={18} />
          </Button>
        </div>
        

      </div>
        
      {/* Nearby Deals List */}
      <div className="overflow-x-auto px-4">
        <div className="flex space-x-3">
          {isLoadingNearby ? (
            Array(3).fill(0).map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm w-40 flex-shrink-0">
                  <Skeleton className="w-full h-24 rounded-t-lg" />
                  <div className="p-2">
                    <div className="flex items-center">
                      <Skeleton className="h-5 w-12 mr-1" />
                      <Skeleton className="h-4 w-10" />
                    </div>
                    <Skeleton className="h-4 w-full mt-1" />
                    <Skeleton className="h-3 w-3/4 mt-1" />
                  </div>
                </div>
              ))
            ) : nearbyPremiumDeals && nearbyPremiumDeals.length > 0 ? (
              nearbyPremiumDeals.slice(0, 4).map((deal: any) => (
                <Link key={deal.id} href={`/product/${deal.id}`}>
                  <div className="bg-white rounded-lg shadow-sm w-40 flex-shrink-0 cursor-pointer hover:shadow-md transition-shadow">
                    <div className="relative">
                      <img 
                        src={deal.imageUrl} 
                        alt={deal.title} 
                        className="w-full h-24 object-cover rounded-t-lg"
                      />
                      <span className="absolute top-1 right-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded">
                        {deal.discountPercentage}%
                      </span>
                    </div>
                    <div className="p-2">
                      <div className="flex items-center justify-between">
                        <span className="bg-gray-50 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                          {deal.storeName}
                        </span>
                        <span className="text-xs text-gray-500">{formatDistanceToKm(deal.distance)}</span>
                      </div>
                      <h3 className="font-medium text-sm mt-1 line-clamp-1">{deal.title}</h3>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-gray-400 line-through">
                          {deal.originalPrice?.toLocaleString()}원
                        </span>
                        <span className="text-sm font-bold text-red-500">
                          {deal.discountPrice?.toLocaleString()}원
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="flex-1 text-center py-8 text-gray-500">
                주변에 할인 상품이 없습니다
              </div>
            )}
          </div>
        </div>
    </div>
  );
}