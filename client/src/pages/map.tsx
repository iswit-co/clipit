import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import GoogleMap from '@/components/GoogleMap';
import { MapPin, Navigation, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import BottomNavigation from '@/components/bottom-navigation';

interface Deal {
  id: number;
  title: string;
  storeName: string;
  discountPrice: number;
  originalPrice: number;
  discountPercentage: number;
  imageUrl: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  distance?: number;
}

export default function MapPage() {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchRadius, setSearchRadius] = useState<number>(5);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);

  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ['/api/discounts/hot'],
  });

  // 사용자 위치 가져하기
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.log('위치 정보를 가져올 수 없습니다:', error);
          // 서울 기본 위치
          setUserLocation({ lat: 37.5665, lng: 126.9780 });
        }
      );
    } else {
      // 서울 기본 위치
      setUserLocation({ lat: 37.5665, lng: 126.9780 });
    }
  }, []);

  // 지도에서 사용할 마커 데이터 준비
  const mapMarkers = deals
    .filter(deal => deal.latitude && deal.longitude)
    .filter(deal => !selectedCategory || deal.category === selectedCategory)
    .map(deal => ({
      lat: deal.latitude!,
      lng: deal.longitude!,
      title: deal.title,
      info: `
        <div class="p-2 max-w-xs">
          <h3 class="font-bold text-sm mb-1">${deal.title}</h3>
          <p class="text-xs text-gray-600 mb-1">${deal.storeName}</p>
          <div class="flex items-center gap-2">
            <span class="text-red-500 font-bold text-sm">${deal.discountPrice.toLocaleString()}원</span>
            <span class="text-gray-400 line-through text-xs">${deal.originalPrice.toLocaleString()}원</span>
            <span class="bg-red-500 text-white text-xs px-1 py-0.5 rounded">${deal.discountPercentage}%</span>
          </div>
        </div>
      `
    }));

  const categories = [
    '가전/가구',
    '패션/미용',
    '식료/건강',
    '여행/스포츠',
    '유아동/키즈',
    '컴퓨터/게임',
    '금융',
    '교육',
    '반려동물/기타',
    '해외직구'
  ];

  const handleMapClick = (lat: number, lng: number) => {
    console.log('지도 클릭:', { lat, lng });
  };

  const handleMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.log('위치 정보를 가져올 수 없습니다:', error);
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>지도 데이터를 로드하는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* 헤더 */}
      <div className="bg-white shadow-sm border-b p-4">
        <h1 className="text-xl font-bold text-gray-800 mb-4">주변 할인 매장</h1>
        
        {/* 필터 컨트롤 */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="카테고리 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 카테고리</SelectItem>
              {categories.map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="반경(km)"
              value={searchRadius}
              onChange={(e) => setSearchRadius(Number(e.target.value))}
              className="w-24"
              min="1"
              max="50"
            />
            <Button onClick={handleMyLocation} variant="outline" size="sm">
              <Navigation className="w-4 h-4 mr-1" />
              내 위치
            </Button>
          </div>
        </div>
      </div>

      {/* 지도 영역 */}
      <div className="flex-1 relative">
        {userLocation && (
          <GoogleMap
            center={userLocation}
            zoom={13}
            markers={mapMarkers}
            onMapClick={handleMapClick}
            className="w-full h-full"
          />
        )}

        {/* 로딩 상태 */}
        {!userLocation && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">위치 정보를 가져오는 중...</p>
            </div>
          </div>
        )}
      </div>

      {/* 하단 정보 패널 */}
      <div className="bg-white border-t p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-800">
            주변 할인 매장 {mapMarkers.length}곳
          </h3>
          <span className="text-sm text-gray-500">
            반경 {searchRadius}km 내
          </span>
        </div>

        {selectedCategory && selectedCategory !== 'all' && (
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm text-gray-600">필터:</span>
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
              {selectedCategory}
            </span>
            <Button
              onClick={() => setSelectedCategory('all')}
              variant="ghost"
              size="sm"
              className="text-xs h-6 px-2"
            >
              초기화
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
          {deals
            .filter(deal => deal.latitude && deal.longitude)
            .filter(deal => !selectedCategory || deal.category === selectedCategory)
            .slice(0, 6)
            .map((deal) => (
              <div
                key={deal.id}
                className="bg-gray-50 rounded-lg p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => setSelectedDeal(deal)}
              >
                <h4 className="font-medium text-sm text-gray-800 mb-1 truncate">
                  {deal.title}
                </h4>
                <p className="text-xs text-gray-600 mb-2">{deal.storeName}</p>
                <div className="flex items-center gap-2">
                  <span className="text-red-500 font-bold text-sm">
                    {deal.discountPrice.toLocaleString()}원
                  </span>
                  <span className="bg-red-500 text-white text-xs px-1 py-0.5 rounded">
                    {deal.discountPercentage}%
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}