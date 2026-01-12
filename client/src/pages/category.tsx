import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import Header from '@/components/header';
import CategoryBanner from '@/components/category-banner';
import CategoryNotice from '@/components/category-notice';
import HotDealsSection from '@/components/hot-deals-section';
import CategoryDealsList from '@/components/category-deals-list';

import BottomNavigation from '@/components/bottom-navigation';
import UploadModal from '@/components/upload-modal';
import ScrollToTopButton from '@/components/scroll-to-top-button';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter, SortAsc, MapPin } from 'lucide-react';

export default function Category() {
  const [, params] = useRoute('/category/:slug');
  const [sortBy, setSortBy] = useState('latest'); // 'latest', 'popular', 'discount'
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [showUploadModal, setShowUploadModal] = useState(false);

  // 지역/시/도 데이터
  const regions = {
    "서울특별시": ["강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구", "노원구", "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구", "성동구", "성북구", "송파구", "양천구", "영등포구", "용산구", "은평구", "종로구", "중구", "중랑구"],
    "부산광역시": ["강서구", "금정구", "남구", "동구", "동래구", "부산진구", "북구", "사상구", "사하구", "서구", "수영구", "연제구", "영도구", "중구", "해운대구", "기장군"],
    "대구광역시": ["남구", "달서구", "동구", "북구", "서구", "수성구", "중구", "달성군"],
    "인천광역시": ["계양구", "남동구", "동구", "미추홀구", "부평구", "서구", "연수구", "중구", "강화군", "옹진군"],
    "광주광역시": ["광산구", "남구", "동구", "북구", "서구"],
    "대전광역시": ["대덕구", "동구", "서구", "유성구", "중구"],
    "울산광역시": ["남구", "동구", "북구", "중구", "울주군"],
    "세종특별자치시": ["세종시"],
    "경기도": ["고양시", "과천시", "광명시", "광주시", "구리시", "군포시", "김포시", "남양주시", "동두천시", "부천시", "성남시", "수원시", "시흥시", "안산시", "안성시", "안양시", "양주시", "오산시", "용인시", "의왕시", "의정부시", "이천시", "파주시", "평택시", "포천시", "하남시", "화성시", "가평군", "양평군", "여주시", "연천군"],
    "강원도": ["강릉시", "동해시", "삼척시", "속초시", "원주시", "춘천시", "태백시", "고성군", "양구군", "양양군", "영월군", "인제군", "정선군", "철원군", "평창군", "홍천군", "화천군", "횡성군"],
    "충청북도": ["제천시", "청주시", "충주시", "괴산군", "단양군", "보은군", "영동군", "옥천군", "음성군", "증평군", "진천군"],
    "충청남도": ["계룡시", "공주시", "논산시", "당진시", "보령시", "서산시", "아산시", "천안시", "금산군", "부여군", "서천군", "예산군", "청양군", "태안군", "홍성군"],
    "전라북도": ["군산시", "김제시", "남원시", "익산시", "전주시", "정읍시", "고창군", "무주군", "부안군", "순창군", "완주군", "임실군", "장수군", "진안군"],
    "전라남도": ["광양시", "나주시", "목포시", "순천시", "여수시", "강진군", "고흥군", "곡성군", "구례군", "담양군", "무안군", "보성군", "신안군", "영광군", "영암군", "완도군", "장성군", "장흥군", "진도군", "함평군", "해남군", "화순군"],
    "경상북도": ["경산시", "경주시", "구미시", "김천시", "문경시", "상주시", "안동시", "영주시", "영천시", "포항시", "고령군", "군위군", "봉화군", "성주군", "영덕군", "영양군", "예천군", "울릉군", "울진군", "의성군", "청도군", "청송군", "칠곡군"],
    "경상남도": ["거제시", "김해시", "마산시", "밀양시", "사천시", "양산시", "진주시", "진해시", "창원시", "통영시", "거창군", "고성군", "남해군", "산청군", "의령군", "창녕군", "하동군", "함안군", "함양군", "합천군"],
    "제주특별자치도": ["제주시", "서귀포시"]
  };

  const [availableCities, setAvailableCities] = useState<string[]>([]);

  const categorySlug = params?.slug || '';
  
  // 카테고리 이름 매핑
  const categoryNames: { [key: string]: string } = {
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

  const categoryName = categoryNames[categorySlug] || '카테고리';

  // 지역 선택 핸들러
  const handleRegionChange = (region: string) => {
    setSelectedRegion(region);
    setSelectedCity(''); // 지역 변경시 시/군/구 초기화
    if (region && regions[region as keyof typeof regions]) {
      setAvailableCities(regions[region as keyof typeof regions]);
    } else {
      setAvailableCities([]);
    }
  };

  // API 쿼리 파라미터 생성
  const buildQueryParams = (baseParams: Record<string, string>) => {
    const params = new URLSearchParams(baseParams);
    if (selectedRegion && selectedRegion !== 'all') {
      params.append('region', selectedRegion);
    }
    if (selectedCity && selectedCity !== 'all') {
      params.append('city', selectedCity);
    }
    return params.toString();
  };

  // 카테고리별 할인 정보 조회
  const { data: categoryDeals, isLoading } = useQuery({
    queryKey: ['/api/discounts/category', categorySlug, sortBy, selectedRegion, selectedCity],
    queryFn: () => {
      const queryParams = buildQueryParams({ category: categorySlug, sortBy });
      return fetch(`/api/discounts/category/${categorySlug}?${queryParams}`).then(res => res.json());
    },
    enabled: !!categorySlug,
    staleTime: 0,
    gcTime: 0,
  });

  // 카테고리별 프리미엄 특가 조회
  const { data: premiumDeals, isLoading: isLoadingPremium } = useQuery({
    queryKey: ['/api/discounts/premium', categorySlug, sortBy, selectedRegion, selectedCity],
    queryFn: () => {
      const queryParams = buildQueryParams({ category: categorySlug, sortBy });
      return fetch(`/api/discounts/premium?${queryParams}`).then(res => res.json());
    },
    enabled: !!categorySlug,
    staleTime: 0,
    gcTime: 0,
  });

  const { data: communityDeals, isLoading: isLoadingCommunity } = useQuery({
    queryKey: ['/api/discounts/community', categorySlug, sortBy, selectedRegion, selectedCity],
    queryFn: () => {
      const queryParams = buildQueryParams({ category: categorySlug, sortBy });
      return fetch(`/api/discounts/community?${queryParams}`).then(res => res.json());
    },
    enabled: !!categorySlug,
    staleTime: 0,
    gcTime: 0,
  });

  const sortOptions = [
    { value: 'latest', label: '최신순' },
    { value: 'popular', label: '인기순' },
    { value: 'discount', label: '할인율순' }
  ];

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <Header 
        title={categoryName} 
        showBackButton={true} 
        showSearchBar={true} 
      />
      
      <main className="pt-28 pb-20">
        {/* 카테고리 상단 배너 */}
        <div className="mb-4">
          <CategoryBanner categorySlug={categorySlug} />
        </div>

        {/* 카테고리 공지사항 */}
        <div className="px-4">
          <CategoryNotice categorySlug={categorySlug} />
        </div>

        {/* 카테고리 헤더 - Mobile Optimized */}
        <div className="bg-white px-3 sm:px-4 py-3 mb-4 shadow-sm">
          {/* 상단: 제목과 옵션 버튼들 */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-gray-900 truncate">
                📱 {categoryName}
              </h1>
              <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium flex-shrink-0">
                {categoryDeals?.length || 0}개
              </span>
            </div>
            
            {/* 우측 옵션 버튼들 */}
            <div className="flex items-center gap-1 ml-2">
              {/* 정렬 옵션 - 작은 버튼들 */}
              {sortOptions.map(option => (
                <Button
                  key={option.value}
                  variant={sortBy === option.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSortBy(option.value)}
                  className={`h-6 px-2 text-[10px] font-medium min-w-[44px] ${
                    sortBy === option.value 
                      ? "bg-primary text-white border-primary" 
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
          
          {/* 하단: 설명 */}
          <div className="space-y-3">
            <p className="text-xs text-gray-500">오늘의 핫한 할인 정보를 확인해보세요</p>
          </div>

          {/* 지역 필터 섹션 */}
          <div className="border-t pt-3">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">지역 필터</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={selectedRegion} onValueChange={handleRegionChange}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="지역/시/도" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 지역</SelectItem>
                  {Object.keys(regions).map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select 
                value={selectedCity} 
                onValueChange={setSelectedCity}
                disabled={!selectedRegion || selectedRegion === 'all'}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="시/군/구" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체</SelectItem>
                  {availableCities.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>







        {/* 프리미엄 특가존 */}
        <div className="mb-6">
          <div className="px-4 mb-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center">
                  💎 프리미엄 특가존
                </h2>
                <p className="text-xs text-gray-500 mt-1">프리미엄 회원들의 고품질 할인 정보</p>
              </div>
              <div className="text-xs text-gray-400">
                {isLoadingPremium ? '로딩중...' : `총 ${premiumDeals?.length || 0}개`}
              </div>
            </div>
          </div>
          
          <HotDealsSection 
            hotDeals={premiumDeals as any || []} 
            isLoading={isLoadingPremium}
            showTitle={false}
          />
        </div>

        {/* 사용자 공유 할인정보 */}
        <div className="mb-6">
          <div className="px-4 mb-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center">
                  💬 커뮤니티 공유
                </h2>
                <p className="text-xs text-gray-500 mt-1">사용자들이 직접 올린 할인 정보</p>
              </div>
              <div className="text-xs text-gray-400">
                {isLoadingCommunity ? '로딩중...' : `총 ${communityDeals?.length || 0}개`}
              </div>
            </div>
          </div>
          
          <CategoryDealsList 
            deals={communityDeals as any || []} 
            isLoading={isLoadingCommunity}
          />
        </div>

        {/* 빈 상태 */}
        {!isLoading && !isLoadingCommunity && 
         (!(categoryDeals as any)?.length && !(communityDeals as any)?.length) && (
          <div className="text-center py-12 px-4">
            <div className="text-6xl mb-4">🛒</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              아직 {categoryName} 할인정보가 없어요
            </h3>
            <p className="text-gray-600 mb-6">
              첫 번째 할인정보를 등록해서 다른 사용자들과 공유해보세요!
            </p>
            <Button onClick={() => window.location.href = '/upload-discount'}>
              첫 할인정보 등록하기
            </Button>
          </div>
        )}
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