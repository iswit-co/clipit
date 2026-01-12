import { useState } from 'react';
import { Link } from 'wouter';
import { Heart, ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice, formatDistanceToKm } from '@/lib/utils';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import LazyImage from './LazyImage';

export interface HotDeal {
  id: number;
  title: string;
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage: number;
  distance: number;
  imageUrl: string;
  isFavorite: boolean;
  createdAt: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

interface HotDealsSectionProps {
  hotDeals: HotDeal[] | undefined;
  isLoading: boolean;
  showTitle?: boolean;
  title?: string;
  subtitle?: string;
  moreLink?: string;
}

export default function HotDealsSection({ 
  hotDeals, 
  isLoading, 
  showTitle = true, 
  title = "🔥 프리미엄 특가존",
  subtitle = "멤버십 혜택 독점 딜!",
  moreLink = "/premium-deals"
}: HotDealsSectionProps) {
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [savedItems, setSavedItems] = useState<Record<number, boolean>>({});
  const { toast } = useToast();
  
  const toggleFavorite = (id: number) => {
    setFavorites(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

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
        description: "CLIP 저장에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleClipSave = (e: React.MouseEvent, discountId: number) => {
    e.preventDefault();
    e.stopPropagation();
    saveDiscount.mutate(discountId);
  };
  
  return (
    <div className="mb-3">
      {showTitle && (
        <div className="flex justify-between items-center mb-3 sm:mb-4 px-3 sm:px-4">
          <div className="flex-1 min-w-0 pr-2">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 leading-tight">{title}</h2>
            <p className="text-xs sm:text-sm text-gray-600 font-medium">{subtitle}</p>
          </div>
          {moreLink && (
            <Link href={moreLink} className="flex items-center text-primary hover:text-primary/80 text-xs sm:text-sm font-semibold px-2 sm:px-3 py-1.5 sm:py-2 bg-primary/10 rounded-full flex-shrink-0">
              더보기
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          )}
        </div>
      )}
      
      <div className="grid grid-cols-2 gap-2 sm:gap-3 px-3 sm:px-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-lg overflow-hidden shadow-sm h-56 sm:h-60">
              <Skeleton className="w-full h-28 sm:h-32" />
              <div className="p-2 h-28 flex flex-col">
                <div className="flex justify-between items-start mb-1">
                  <Skeleton className="h-3 sm:h-4 w-6 sm:w-8" />
                  <Skeleton className="h-2 sm:h-3 w-10 sm:w-12" />
                </div>
                <Skeleton className="h-3 sm:h-4 w-full mb-1" />
                <Skeleton className="h-2 sm:h-3 w-2/3 mb-1" />
                <div className="flex justify-between items-end mt-auto">
                  <div className="flex flex-col space-y-0.5">
                    <Skeleton className="h-2 sm:h-3 w-10 sm:w-12" />
                    <Skeleton className="h-3 sm:h-4 w-14 sm:w-16" />
                  </div>
                  <Skeleton className="h-2 sm:h-3 w-6 sm:w-8" />
                </div>
              </div>
            </div>
          ))
        ) : hotDeals && hotDeals.length > 0 ? (
          hotDeals.map((deal) => (
            <Link key={deal.id} href={`/discount/${deal.id}`}>
              <div className={`bg-white rounded-lg overflow-hidden shadow-sm cursor-pointer hover:shadow-md transition-all duration-150 active:scale-[0.98] h-56 sm:h-60 w-full flex flex-col ${deal.isDiscountEnded ? 'grayscale opacity-75' : ''}`}>
                <div className="relative h-28 sm:h-32 flex-shrink-0 overflow-hidden">
                  <LazyImage 
                    src={deal.imageUrl} 
                    alt={deal.title} 
                    className="w-full h-full object-cover object-center"
                    loading="lazy"
                    onLoad={() => {
                      console.log('Image loaded successfully:', deal.imageUrl);
                    }}
                    onError={() => {
                      console.log('Image failed to load:', deal.imageUrl);
                    }}
                  />
                  {deal.isDiscountEnded && (
                    <div className="absolute top-1 left-1 bg-gray-500 text-white text-[10px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">
                      할인종료
                    </div>
                  )}
                </div>
                <div className="p-2 flex-1 flex flex-col min-h-0">
                  <div className="flex justify-between items-start mb-1">
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1 py-0.5 rounded">
                      {deal.discountPercentage || Math.round(((deal.originalPrice - deal.discountPrice) / deal.originalPrice) * 100)}%
                    </span>
                    <div className="flex items-center text-[10px] text-gray-500">
                      <MapPin className="h-2.5 w-2.5 mr-0.5" />
                      {formatDistanceToKm(deal.distance)}
                    </div>
                  </div>
                  
                  <div className="flex-1 min-h-0 flex flex-col">
                    {/* 상품명 - 한 줄로 제한하되 텍스트가 완전히 보이도록 높이 조정 */}
                    <h3 className="text-xs font-semibold text-gray-900 mb-2 h-5 flex items-center overflow-hidden text-ellipsis whitespace-nowrap">
                      {deal.title}
                    </h3>
                    
                    {/* 매장이름과 CLIP 버튼 - 가로 배치 */}
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[10px] text-gray-600 line-clamp-1 flex-1 mr-2">{deal.storeName}</p>
                      <button 
                        className={`bg-white/90 text-primary font-bold text-[10px] px-1.5 py-0.5 rounded-full shadow-sm border border-primary/20 hover:bg-primary/5 hover:border-primary/30 transition-all flex-shrink-0 ${savedItems[deal.id] ? 'bg-primary/10' : ''}`}
                        onClick={(e) => handleClipSave(e, deal.id)}
                        disabled={saveDiscount.isPending}
                      >
                        CLIP
                      </button>
                    </div>
                  </div>
                  
                  {/* 가격 정보 - 하단 고정 */}
                  <div className="flex items-end justify-between mt-auto">
                    <div className="flex flex-col">
                      <span className="text-[10px] line-through text-gray-400 leading-tight">
                        {formatPrice(deal.originalPrice)}
                      </span>
                      <span className="text-xs font-bold text-red-500 leading-tight">
                        {formatPrice(deal.discountPrice)}
                      </span>
                    </div>
                    <div className="text-[9px] text-gray-500">
                      {typeof deal.createdAt === 'string' ? new Date(deal.createdAt).toLocaleDateString() : '최근'}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="col-span-2 text-center py-8 text-gray-500">
            현재 진행 중인 할인이 없습니다
          </div>
        )}
      </div>
    </div>
  );
}