import { useState } from 'react';
import { Link } from 'wouter';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import UploadModal from '@/components/upload-modal';
import CategoryTabs from '@/components/category-tabs';
import HotDealsSection from '@/components/hot-deals-section';
import CategoryNotice from '@/components/category-notice';
import { useQuery } from '@tanstack/react-query';
import { HotDeal } from '@/components/hot-deals-section';

export default function PremiumDeals() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showUploadModal, setShowUploadModal] = useState(false);

  const { data: premiumDeals, isLoading } = useQuery<HotDeal[]>({
    queryKey: ['/api/discounts/premium', selectedCategory],
    queryFn: async () => {
      const url = selectedCategory === 'all' 
        ? '/api/discounts/premium'
        : `/api/discounts/premium?category=${selectedCategory}`;
      const response = await fetch(url);
      return response.json();
    }
  });

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <Header title="💎 프리미엄 특가존" showBackButton={true} />
      
      <main className="pt-24 pb-20 px-3 sm:px-4">
        {/* 공지사항 */}
        <CategoryNotice categorySlug="premium" />

        {/* 상단 설명 - Mobile Optimized */}
        <div className="mb-4 sm:mb-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-3 sm:p-4 text-white mx-1 sm:mx-0">
          <h2 className="text-lg sm:text-xl font-bold mb-2">💎 프리미엄 회원 전용 특가</h2>
          <p className="text-xs sm:text-sm opacity-90 leading-relaxed">
            프리미엄 회원들이 공유하는 엄선된 고품질 할인 정보를 만나보세요
          </p>
        </div>

        {/* 카테고리 탭 */}
        <div className="mb-6">
          <CategoryTabs onCategoryChange={handleCategoryChange} />
        </div>

        {/* 프리미엄 특가 목록 - Mobile Optimized */}
        <div className="mb-6">
          <div className="px-1 mb-4">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 pr-2">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center leading-tight">
                  💎 {selectedCategory === 'all' ? '전체 프리미엄 특가' : `${getCategoryName(selectedCategory)} 프리미엄 특가`}
                </h2>
                <p className="text-xs text-gray-500 mt-1">프리미엄 회원들의 고품질 할인 정보</p>
              </div>
              <div className="text-xs text-gray-400 flex-shrink-0 text-right">
                {isLoading ? '로딩중...' : `총 ${premiumDeals?.length || 0}개`}
              </div>
            </div>
          </div>
          
          <HotDealsSection 
            hotDeals={premiumDeals || []} 
            isLoading={isLoading}
            showTitle={false}
          />
        </div>

        {/* 빈 상태 */}
        {!isLoading && (!premiumDeals || premiumDeals.length === 0) && (
          <div className="text-center py-12 px-4">
            <div className="text-6xl mb-4">💎</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {selectedCategory === 'all' 
                ? '아직 프리미엄 특가가 없어요' 
                : `${getCategoryName(selectedCategory)} 프리미엄 특가가 없어요`
              }
            </h3>
            <p className="text-gray-600 mb-6">
              프리미엄 회원이 되어 고품질 할인 정보를 공유해보세요!
            </p>
            <Link href="/membership">
              <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-colors">
                프리미엄 가입하기
              </div>
            </Link>
          </div>
        )}
      </main>

      <BottomNavigation onUploadClick={() => setShowUploadModal(true)} />
      
      <UploadModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)} 
      />
    </div>
  );
}

// 카테고리 코드를 한글 이름으로 변환하는 함수
function getCategoryName(category: string): string {
  const categoryNames: { [key: string]: string } = {
    'electronics-furniture': '가전/가구',
    'fashion-beauty': '패션/뷰티',
    'food-health': '식품/건강',
    'computer-games': '컴퓨터/게임',
    'travel-sports': '여행/스포츠',
    'kids': '키즈',
    'finance': '금융',
    'education': '교육',
    'pets-other': '애완동물/기타',
    'international': '해외',
  };
  
  return categoryNames[category] || category;
}