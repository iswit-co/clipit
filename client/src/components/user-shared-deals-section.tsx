import { useState } from 'react';
import { Link } from 'wouter';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowRight, Heart, HeartCrack, MessageSquare, Bookmark, Share2, User } from 'lucide-react';
import { formatTimeAgo, maskUsername } from '@/lib/utils';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import LazyImage from './LazyImage';

export interface UserDeal {
  id: number;
  user: {
    id: number;
    username: string;
    profileImage?: string;
  };
  title?: string;
  content: string;
  imageUrl: string;
  originalPrice?: number;
  discountPrice?: number;
  likes: number;
  dislikes: number;
  comments: number;
  saved: boolean;
  createdAt: string;
  storeName: string;
  category: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

interface UserSharedDealsSectionProps {
  userDeals: UserDeal[] | undefined;
  isLoading: boolean;
}

export default function UserSharedDealsSection({ userDeals, isLoading }: UserSharedDealsSectionProps) {
  const [expandedDeal, setExpandedDeal] = useState<number | null>(null);
  const [savedItems, setSavedItems] = useState<Record<number, boolean>>({});
  const { toast } = useToast();
  
  // 안전한 데이터 처리
  const safeUserDeals = Array.isArray(userDeals) ? userDeals : [];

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

  const handleLike = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    // TODO: Implement like functionality
  };

  const handleComment = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    // TODO: Implement comment functionality
  };

  const handleShare = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    // TODO: Implement share functionality
  };

  const toggleExpanded = (dealId: number) => {
    setExpandedDeal(expandedDeal === dealId ? null : dealId);
  };

  const truncateText = (text: string | undefined, maxLength: number) => {
    if (!text || typeof text !== 'string') return '';
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  };

  // 로딩 중이거나 데이터가 없을 때의 처리
  if (isLoading) {
    return (
      <div className="mb-6">
        <div className="flex justify-between items-center px-4 mb-3">
          <h2 className="text-lg font-bold">실시간 핫한 할인</h2>
        </div>
        <div className="px-4 space-y-3">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-lg overflow-hidden shadow-sm p-3 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-48 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (safeUserDeals.length === 0) {
    return (
      <div className="mb-6">
        <div className="flex justify-between items-center px-4 mb-3">
          <h2 className="text-lg font-bold">실시간 핫한 할인</h2>
        </div>
        <div className="px-4">
          <div className="bg-white rounded-lg p-8 text-center">
            <p className="text-gray-500">아직 공유된 할인 정보가 없습니다.</p>
          </div>
        </div>
      </div>
    );
  }

  const handleLike = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Liked deal:', dealId);
  };

  const handleComment = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Comment on deal:', dealId);
  };

  const handleSave = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Saved deal:', dealId);
  };

  const handleShare = (e: React.MouseEvent, dealId: number) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Shared deal:', dealId);
  };
  
  return (
    <div className="mb-6">
      <div className="mb-4">
        <h2 className="text-xl font-extrabold text-gray-900 mb-1">🏆 커뮤니티 베스트</h2>
        <p className="text-sm text-gray-600 font-medium">실제 구매 후기가 있는 진짜 꿀딜!</p>
        <Link href="/community" className="inline-flex items-center text-primary hover:text-primary/80 text-sm font-semibold mt-2">
          전체 후기 보기
          <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </div>
      
      <div className="space-y-3">
        {isLoading ? (
          Array(2).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-lg overflow-hidden shadow-sm p-4">
              <div className="flex items-center mb-2">
                <Skeleton className="w-8 h-8 rounded-full mr-2" />
                <div>
                  <Skeleton className="h-4 w-24 mb-1" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-48 w-full rounded-lg mb-2" />
              <div className="flex items-center justify-between text-sm text-gray-600">
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-5 w-10" />
              </div>
              <div className="mt-2 flex items-center">
                <Skeleton className="h-5 w-16 mr-1 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))
        ) : safeUserDeals.length > 0 ? (
          safeUserDeals.slice(0, 50).map((deal, index) => (
            <Link key={deal.id} href={`/discount/${deal.id}`}>
              <div className={`bg-white rounded-lg overflow-hidden shadow-sm p-4 relative cursor-pointer hover:shadow-md transition-shadow ${deal.isDiscountEnded ? 'opacity-60' : ''}`}>
                {deal.isDiscountEnded && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 bg-opacity-75 text-white px-4 py-2 rounded-lg text-sm font-medium z-10">
                    할인종료
                  </div>
                )}
                
                <div className="flex items-center mb-2">
                  <Avatar className="w-8 h-8 mr-2">
                    <AvatarImage src={deal.user.profileImage} alt={deal.user.username} />
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{maskUsername(deal.user.username)}</p>
                    <p className="text-xs text-gray-500">{formatTimeAgo(new Date(deal.createdAt))}</p>
                  </div>
                </div>
                
                <p className="text-sm text-gray-800 mb-2">
                  {expandedDeal === deal.id ? deal.content : truncateText(deal.content, 100)}
                  {deal.content.length > 100 && (
                    <button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleExpanded(deal.id);
                      }}
                      className="text-blue-500 text-xs ml-1"
                    >
                      {expandedDeal === deal.id ? '접기' : '더보기'}
                    </button>
                  )}
                </p>
                
                <div className="relative mb-3">
                  <img 
                    src={deal.imageUrl} 
                    alt="할인 상품" 
                    className={`w-full h-48 object-cover rounded-lg ${deal.isDiscountEnded ? 'grayscale' : ''}`}
                  />
                  {deal.isDiscountEnded && (
                    <div className="absolute top-2 left-2 bg-gray-500 text-white text-xs font-medium px-2 py-1 rounded-full">
                      할인종료
                    </div>
                  )}
                </div>
                
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center hover:text-red-500"
                    onClick={(e) => handleLike(e, deal.id)}
                  >
                    <Heart className="mr-1 h-4 w-4 fill-red-500" />
                    <span>{deal.likes}</span>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center hover:text-gray-600"
                    onClick={(e) => e.preventDefault()}
                  >
                    <HeartCrack className="mr-1 h-4 w-4" />
                    <span>{deal.dislikes}</span>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center"
                    onClick={(e) => handleComment(e, deal.id)}
                  >
                    <MessageSquare className="mr-1 h-4 w-4" />
                    <span>{deal.comments}</span>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center"
                    onClick={(e) => handleShare(e, deal.id)}
                  >
                    <Share2 className="mr-1 h-4 w-4" />
                    <span>공유</span>
                  </Button>
                </div>
                
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded mr-1">{deal.storeName}</span>
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded">{deal.category}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`px-2 py-1 rounded-lg text-xs font-medium transition-all border border-primary/20 bg-white/90 text-primary hover:bg-primary/5 hover:border-primary/30 shadow-sm ml-2 ${savedItems[deal.id] ? 'bg-primary/10' : ''}`}
                    onClick={(e) => handleClipSave(e, deal.id)}
                    disabled={saveDiscount.isPending}
                  >
                    <Bookmark className={`mr-1 h-3 w-3 ${savedItems[deal.id] ? 'fill-current' : ''}`} />
                    <span>CLIP</span>
                  </Button>
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="text-center py-10 text-gray-500">
            아직 공유된 할인 정보가 없습니다
          </div>
        )}
      </div>
    </div>
  );
}