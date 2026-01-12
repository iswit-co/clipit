import { useState } from 'react';
import { Link } from 'wouter';
import { Heart, HeartCrack, MessageSquare, MapPin, Clock } from 'lucide-react';
import { formatTimeAgo, formatPrice, calculateDiscountedPrice, maskUsername } from '@/lib/utils';
import LazyImage from './LazyImage';

export interface CategoryDeal {
  id: number;
  user: {
    id: number;
    username: string;
    profileImage?: string;
  };
  title: string;
  description: string;
  imageUrl: string;
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage: number;
  distance: number;
  likes: number;
  comments: number;
  saved: boolean;
  createdAt: string;
  category: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

interface CategoryDealsListProps {
  deals: CategoryDeal[] | undefined;
  isLoading: boolean;
}

export default function CategoryDealsList({ deals, isLoading }: CategoryDealsListProps) {
  const [savedDeals, setSavedDeals] = useState<Set<number>>(new Set());

  const handleSave = (dealId: number) => {
    setSavedDeals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dealId)) {
        newSet.delete(dealId);
      } else {
        newSet.add(dealId);
      }
      return newSet;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4 px-4">
        {[...Array(5)].map((_, index) => (
          <div key={index} className="bg-white rounded-lg p-4 shadow-sm animate-pulse">
            <div className="flex space-x-4">
              <div className="w-20 h-20 bg-gray-200 rounded-lg flex-shrink-0"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!deals || deals.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="text-4xl mb-3">📦</div>
        <p className="text-gray-600">아직 등록된 할인정보가 없습니다</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {deals.map((deal, index) => (
        <Link key={deal.id} href={`/discount/${deal.id}`}>
          <div className={`bg-white shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-md transition-shadow ${deal.isDiscountEnded ? 'grayscale opacity-75' : ''}`}>
            <div className="p-2">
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

              <div className="flex space-x-3">
                {/* 상품 이미지 */}
                <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                  <img 
                    src={deal.imageUrl} 
                    alt="할인 상품" 
                    className="w-full h-full object-cover"
                  />
                  {deal.isDiscountEnded && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                      <span className="text-white text-xs font-medium px-1 py-0.5 bg-gray-600 rounded">종료</span>
                    </div>
                  )}
                </div>

                {/* 상품 정보 */}
                <div className="flex-1 min-w-0 flex flex-col">
                  {/* 상품명 */}
                  <h3 className="font-bold text-gray-900 text-sm line-clamp-1 mb-1">
                    {deal.title}
                  </h3>
                  
                  {/* 사용자 설명 */}
                  <p className="text-gray-700 text-xs line-clamp-1 mb-1">
                    {deal.description}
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
                        <span className="text-xs">0</span>
                      </button>
                      <button className="flex items-center space-x-1 text-gray-600 hover:text-blue-500 transition-colors p-1 -m-1 active:scale-95">
                        <MessageSquare className="w-4 h-4" />
                        <span className="text-xs">{deal.comments || 0}</span>
                      </button>
                      
                      <button 
                        className="bg-white/90 text-primary font-bold text-[10px] px-1.5 py-0.5 rounded-full shadow-sm border border-primary/20 hover:bg-primary/5 hover:border-primary/30 transition-all"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSave(deal.id);
                        }}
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
  );
}