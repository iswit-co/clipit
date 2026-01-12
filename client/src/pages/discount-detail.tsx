import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { ArrowLeft, Heart, Share2, MapPin, Clock, User, ThumbsUp, MessageSquare, Bookmark, Edit, Trash2, MoreVertical, ArrowUp, HeartCrack, ExternalLink, Camera, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatPrice, formatTimeAgo, maskUsername } from '@/lib/utils';
import { MapView } from '@/components/map-view';
import GoogleMapsWrapper from '@/components/google-maps-wrapper';
import BottomNavigation from '@/components/bottom-navigation';
import CategoryTabs from '@/components/category-tabs';
import Header from '@/components/header';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import LazyImage from '@/components/LazyImage';

interface DiscountDetail {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  additionalImages?: string[];
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage?: number;
  category: string;
  websiteUrl?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  region?: string;
  city?: string;
  userId: number;
  user: {
    id: number;
    username: string;
    profileImage?: string;
    membershipType: string;
  };
  likes: number;
  comments: number;
  createdAt: string;
  expiresAt: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

interface Comment {
  id: number;
  userId: number;
  username: string;
  profileImage?: string;
  content: string;
  createdAt: string;
}

export default function DiscountDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // Edit form state
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    originalPrice: '',
    discountPrice: '',
    storeName: '',
    category: '',
    websiteUrl: ''
  });
  
  // 실제 사용자 인증 정보
  const { user: currentUser, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
    enabled: !!id,
  });

  const discountData = discount as DiscountDetail;
  
  // 할인율 계산
  const discountPercentage = discountData ? 
    Math.round(((discountData.originalPrice - discountData.discountPrice) / discountData.originalPrice) * 100) : 0;

  // 작성자의 상세 정보 가져오기
  const { data: authorData } = useQuery({
    queryKey: [`/api/users/${discountData?.userId}`],
    enabled: !!discountData?.userId,
  });

  // 작성자의 게시글 수 가져오기
  const { data: authorPosts } = useQuery({
    queryKey: [`/api/user/${discountData?.userId}/uploads`],
    enabled: !!discountData?.userId,
  });

  // 작성자의 팔로워 정보 가져오기
  const { data: authorFollowCounts } = useQuery({
    queryKey: [`/api/user/${discountData?.userId}/follow-counts`],
    enabled: !!discountData?.userId,
  });

  // Check if user is premium member and has location data
  const isPremiumUser = discountData?.user?.membershipType === 'PREMIUM' || discountData?.user?.membershipType === 'premium';
  // Only show map if premium user actually provided a specific address during registration
  // Check if address field exists and has meaningful content (not just region/city selection)
  const hasLocation = discountData && 
    isPremiumUser &&
    discountData.address && 
    discountData.address.trim() !== '' &&
    discountData.latitude != null && 
    discountData.longitude != null && 
    discountData.latitude !== 0 && 
    discountData.longitude !== 0;

  // Scroll to top functionality
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollToTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    // 브라우저 히스토리가 있으면 뒤로가기, 없으면 홈으로
    if (window.history.length > 1) {
      window.history.back();
    } else {
      setLocation('/');
    }
  };

  const toggleLike = () => {
    if (isDisliked) setIsDisliked(false); // 싫어요가 눌려있으면 해제
    setIsLiked(!isLiked);
  };

  const toggleDislike = () => {
    if (isLiked) setIsLiked(false); // 좋아요가 눌려있으면 해제
    setIsDisliked(!isDisliked);
  };

  // Save/Unsave discount API
  const saveDiscount = useMutation({
    mutationFn: async (discountId: number) => {
      if (isSaved) {
        return apiRequest('DELETE', `/api/user/unsave-discount/${discountId}`);
      } else {
        return apiRequest('POST', '/api/user/save-discount', { discountId });
      }
    },
    onSuccess: () => {
      setIsSaved(!isSaved);
      toast({
        title: isSaved ? "CLIP 해제" : "CLIP 저장",
        description: isSaved ? "나의CLIP에서 제거되었습니다." : "나의CLIP에 저장되었습니다.",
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

  const toggleSave = () => {
    if (discountData) {
      saveDiscount.mutate(discountData.id);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: discountData?.title,
        text: discountData?.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('링크가 복사되었습니다!');
    }
  };

  const handleAddComment = () => {
    if (newComment.trim() && currentUser) {
      const comment: Comment = {
        id: Date.now(),
        userId: currentUser.id,
        username: currentUser.username,
        content: newComment,
        createdAt: new Date().toISOString()
      };
      setComments([...comments, comment]);
      setNewComment('');
    }
  };

  // Initialize edit form when modal opens
  const handleEdit = () => {
    if (discountData) {
      setEditForm({
        title: discountData.title,
        description: discountData.description,
        originalPrice: discountData.originalPrice.toString(),
        discountPrice: discountData.discountPrice.toString(),
        storeName: discountData.storeName,
        category: discountData.category,
        websiteUrl: discountData.websiteUrl || ''
      });
      setShowEditModal(true);
    }
  };

  // Update discount mutation
  const updateDiscount = useMutation({
    mutationFn: async (updateData: any) => {
      return apiRequest('PATCH', `/api/discounts/${discountData.id}`, updateData);
    },
    onSuccess: () => {
      toast({
        title: "수정 완료",
        description: "광고가 성공적으로 수정되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
      setShowEditModal(false);
    },
    onError: (error: any) => {
      toast({
        title: "수정 실패",
        description: error.message || "광고 수정에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Handle edit form submission
  const handleEditSubmit = () => {
    if (!editForm.title.trim() || !editForm.description.trim()) {
      toast({
        title: "오류",
        description: "제목과 설명을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    const originalPrice = parseInt(editForm.originalPrice);
    const discountPrice = parseInt(editForm.discountPrice);

    if (isNaN(originalPrice) || isNaN(discountPrice) || originalPrice <= 0 || discountPrice <= 0) {
      toast({
        title: "오류",
        description: "올바른 가격을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (discountPrice >= originalPrice) {
      toast({
        title: "오류",
        description: "할인가는 원가보다 낮아야 합니다.",
        variant: "destructive",
      });
      return;
    }

    updateDiscount.mutate({
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      originalPrice,
      discountPrice,
      storeName: editForm.storeName.trim(),
      category: editForm.category,
      websiteUrl: editForm.websiteUrl.trim()
    });
  };

  // 할인 종료 API (기존의 deleteDiscount를 endDiscount로 변경)
  const endDiscountFromDelete = useMutation({
    mutationFn: async (discountId: number) => {
      return apiRequest('PATCH', `/api/discounts/${discountId}/end`, { endedBy: 'user' });
    },
    onSuccess: () => {
      toast({
        title: "할인 종료",
        description: "할인이 종료되었습니다. 게시글은 흑백으로 표시됩니다.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/discounts'] });
      setLocation('/');
    },
    onError: () => {
      toast({
        title: "할인 종료 실패",
        description: "할인 종료에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // 할인 종료 API
  const endDiscount = useMutation({
    mutationFn: async (discountId: number) => {
      return apiRequest('PATCH', `/api/discounts/${discountId}/end`);
    },
    onSuccess: () => {
      toast({
        title: "할인 종료",
        description: "할인이 성공적으로 종료되었습니다.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
    },
    onError: () => {
      toast({
        title: "종료 실패",
        description: "할인 종료에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    if (confirm('이 할인을 종료하시겠습니까? (완전 삭제는 관리자만 가능합니다)')) {
      endDiscountFromDelete.mutate(discountData.id);
    }
  };

  const handleEndDiscount = () => {
    if (confirm('정말로 이 할인을 종료하시겠습니까?')) {
      endDiscount.mutate(discountData.id);
    }
  };

  // Parse additionalImages if it's a JSON string
  let additionalImages = [];
  if (discountData?.additionalImages) {
    try {
      additionalImages = typeof discountData.additionalImages === 'string' 
        ? JSON.parse(discountData.additionalImages) 
        : discountData.additionalImages;
    } catch (error) {
      console.error('Error parsing additional images:', error);
      additionalImages = [];
    }
  }
  
  // 일반 사용자는 1개, 프리미엄 사용자는 최대 3개 이미지
  const maxImages = isPremiumUser ? 3 : 1;
  const allImages = discountData?.imageUrl 
    ? [discountData.imageUrl, ...additionalImages].filter(Boolean).slice(0, maxImages)
    : [];
  const isAuthor = discountData?.userId === currentUser?.id;
  const canManage = isAuthor && currentUser; // 작성자이면서 로그인한 경우에만 관리 가능

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm p-4 flex items-center">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="ml-2 text-lg font-semibold">할인 상세정보</h1>
        </div>
        <div className="p-4">
          <div className="bg-white rounded-lg p-4 animate-pulse">
            <div className="h-64 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-6 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 bg-gray-200 rounded mb-4"></div>
            <div className="flex justify-between">
              <div className="h-6 bg-gray-200 rounded w-24"></div>
              <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!discountData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm p-4 flex items-center">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="ml-2 text-lg font-semibold">할인 상세정보</h1>
        </div>
        <div className="p-4 text-center">
          <p className="text-gray-500">할인 정보를 찾을 수 없습니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header with Back Button and Share */}
      <div className="bg-white p-4 flex items-center justify-between sticky top-0 z-20 border-b border-gray-100">
        <Button variant="ghost" size="icon" onClick={handleBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold">상품 상세</h1>
        <Button variant="ghost" size="icon" onClick={handleShare}>
          <Share2 className="h-5 w-5" />
        </Button>
      </div>

      {/* 공지사항 */}
      <div className="bg-blue-50 border-l-4 border-blue-400 p-3 mx-4 my-2">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">!</span>
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm text-blue-700 font-medium">
              📢 중요 공지사항
            </p>
            <p className="text-xs text-blue-600 mt-1">
              할인 정보 공유 시 허위 정보 게시는 금지되며, 발견 시 계정 제재가 있을 수 있습니다.
            </p>
          </div>
        </div>
      </div>

      <div className="pb-20 bg-white">
        {/* 1. 회원정보 - Clean & Minimal */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={discountData.user.profileImage} />
              <AvatarFallback className="bg-gray-200 text-gray-600">
                <User className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-sm text-gray-900">
                  {maskUsername(discountData.user.username)}
                </span>
                {isPremiumUser && (
                  <Badge variant="default" className="text-xs bg-orange-500 text-white px-1.5 py-0.5">
                    프리미엄
                  </Badge>
                )}
              </div>
              <div className="flex items-center space-x-3 text-xs text-gray-500 mt-0.5">
                <span>게시글 {Array.isArray(authorPosts) ? authorPosts.length : 0}</span>
                <span>팔로워 {(authorFollowCounts as any)?.followers || 0}</span>
                <span>{formatTimeAgo(discountData.createdAt)}</span>
              </div>
              {(authorData as any)?.bio && (
                <div className="text-xs text-gray-600 mt-1 leading-relaxed">
                  {(authorData as any).bio}
                </div>
              )}
            </div>
            
            {/* 관리 버튼들 */}
            {canManage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleEndDiscount}>
                    <Clock className="h-4 w-4 mr-2" />
                    할인 종료
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                    <Trash2 className="h-4 w-4 mr-2" />
                    할인종료
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* 2. 상품이미지 - Clean Layout */}
        <div className="relative bg-gray-50">
          <LazyImage 
            src={allImages[currentImageIndex]} 
            alt={discountData.title}
            className={`w-full h-80 object-cover ${discountData.isDiscountEnded ? 'grayscale' : ''}`}
          />
          {discountData.isDiscountEnded && (
            <div className="absolute top-3 left-3 bg-black/70 text-white text-xs font-medium px-2 py-1 rounded">
              할인종료
            </div>
          )}
          {allImages.length > 1 && (
            <div className="absolute bottom-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded">
              {currentImageIndex + 1} / {allImages.length}
            </div>
          )}
        </div>
        
        {/* Image thumbnails */}
        {allImages.length > 1 && (
          <div className="flex space-x-2 p-3 bg-white border-b border-gray-100 overflow-x-auto">
            {allImages.map((image, index) => (
              <LazyImage
                key={index}
                src={image}
                alt={`${discountData.title} ${index + 1}`}
                className={`w-10 h-10 object-cover rounded cursor-pointer border flex-shrink-0 ${
                  index === currentImageIndex ? 'border-gray-800' : 'border-gray-200'
                } ${discountData.isDiscountEnded ? 'grayscale' : ''}`}
                onClick={() => setCurrentImageIndex(index)}
              />
            ))}
          </div>
        )}

        {/* 3. 상품 정보 - Clean & Organized */}
        <div className="bg-white">
          {/* 제목과 기본 정보 */}
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center space-x-2 mb-2">
              <Badge variant="secondary" className="text-xs px-2 py-0.5">
                {discountData.category}
              </Badge>
              <span className="text-xs text-gray-500">
                {discountData.storeName} · {formatTimeAgo(discountData.createdAt)}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-gray-900 mb-2 leading-tight">
              {discountData.title}
            </h1>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-400 line-through">
                  {discountData.originalPrice.toLocaleString()}원
                </span>
                <span className="text-xl font-bold text-red-500">
                  {discountData.discountPrice.toLocaleString()}원
                </span>
              </div>
              {discountPercentage > 0 && (
                <span className="text-sm text-red-500 font-medium bg-red-50 px-2 py-1 rounded">
                  {discountPercentage}% 할인
                </span>
              )}
            </div>
          </div>

          {/* 상품 설명 */}
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {discountData.description}
            </p>
          </div>

          {/* 구매 링크 */}
          {discountData.websiteUrl && (
            <div className="px-4 py-3 border-b border-gray-100">
              <Button 
                asChild
                className="w-full h-10 text-sm font-medium"
              >
                <a 
                  href={discountData.websiteUrl.startsWith('http') ? discountData.websiteUrl : `https://${discountData.websiteUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center space-x-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>구매하러 가기</span>
                </a>
              </Button>
            </div>
          )}
        </div>

        {/* 5. 지도 */}
        {hasLocation ? (
          <div className="bg-white border-b border-gray-100">
            <div className="px-4 py-2 bg-gray-50">
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">매장 위치</span>
              </div>
            </div>
            
            <div className="h-64 relative">
              <img
                src={`https://maps.googleapis.com/maps/api/staticmap?center=${discountData.latitude},${discountData.longitude}&zoom=16&size=600x400&markers=color:red%7C${discountData.latitude},${discountData.longitude}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`}
                alt={`${discountData.storeName} 위치`}
                className="w-full h-full object-cover rounded-lg"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.parentElement!.innerHTML = '<div class="flex items-center justify-center h-full bg-gray-100 text-gray-500"><div class="text-center"><MapPin class="h-8 w-8 mx-auto mb-2"/><p class="text-sm">지도를 불러올 수 없습니다</p></div></div>';
                }}
              />
            </div>
          </div>
        ) : null}

        {/* Action Stats - Compact & Pretty */}
        <div className="px-3 py-2 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button 
                className="flex items-center space-x-1 hover:bg-red-50 rounded-full px-2 py-1 transition-colors"
                onClick={toggleLike}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
                <span className="text-xs font-medium text-gray-700">{isLiked ? discountData.likes + 1 : discountData.likes}</span>
              </button>
              <button 
                className="flex items-center space-x-1 hover:bg-gray-50 rounded-full px-2 py-1 transition-colors"
                onClick={toggleDislike}
              >
                <HeartCrack className={`h-4 w-4 ${isDisliked ? 'fill-gray-600 text-gray-600' : 'text-gray-500'}`} />
                <span className="text-xs font-medium text-gray-700">{isDisliked ? '1' : '0'}</span>
              </button>
              <div className="flex items-center space-x-1 px-2 py-1">
                <MessageSquare className="h-4 w-4 text-gray-500" />
                <span className="text-xs font-medium text-gray-700">{discountData.comments + comments.length}</span>
              </div>
            </div>
            <button 
              className="bg-primary/10 text-primary font-medium text-xs px-3 py-1.5 rounded-full border border-primary/20 hover:bg-primary/20 transition-all"
              onClick={toggleSave}
            >
              <Bookmark className={`h-3 w-3 mr-1 inline ${isSaved ? 'fill-current' : ''}`} />
              CLIP
            </button>
          </div>
        </div>





        {/* Comments Section - Compact & Pretty */}
        <div className="bg-white">
          <div className="px-3 py-2 border-b bg-gray-50/50">
            <h3 className="font-medium text-sm text-gray-700 flex items-center">
              <MessageSquare className="h-4 w-4 mr-1" />
              댓글 {discountData.comments + comments.length}개
            </h3>
          </div>
          
          {/* Add Comment */}
          <div className="p-3 border-b bg-gray-50/30">
            <div className="flex space-x-2">
              <Avatar className="w-6 h-6 flex-shrink-0">
                <AvatarFallback className="bg-gray-300">
                  <User className="h-3 w-3" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Textarea
                  placeholder="댓글을 남겨보세요..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[50px] resize-none text-sm border-gray-200 focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                />
                <div className="flex justify-end mt-1">
                  <Button 
                    size="sm" 
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                    className="h-7 px-3 text-xs"
                  >
                    작성
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Comments List */}
          <div className="divide-y divide-gray-100">
            {comments.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">
                첫 댓글을 남겨보세요
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="p-3">
                  <div className="flex space-x-2">
                    <Avatar className="w-6 h-6 flex-shrink-0">
                      <AvatarImage src={comment.profileImage} />
                      <AvatarFallback className="bg-gray-300">
                        <User className="h-3 w-3" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-xs text-gray-800 truncate">{comment.username}</span>
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-gray-600 text-xs leading-relaxed">{comment.content}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      

      
      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>광고 수정</DialogTitle>
            <DialogDescription>
              광고 정보를 수정하세요.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">제목 *</Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                placeholder="상품 제목을 입력하세요"
                maxLength={15}
              />
              <div className="text-xs text-gray-500 text-right">
                {editForm.title.length}/15
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">설명 *</Label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                placeholder="상품 설명을 입력하세요"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="originalPrice">원가 *</Label>
                <Input
                  id="originalPrice"
                  type="number"
                  value={editForm.originalPrice}
                  onChange={(e) => setEditForm({...editForm, originalPrice: e.target.value})}
                  placeholder="0"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="discountPrice">할인가 *</Label>
                <Input
                  id="discountPrice"
                  type="number"
                  value={editForm.discountPrice}
                  onChange={(e) => setEditForm({...editForm, discountPrice: e.target.value})}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="storeName">상점명</Label>
              <Input
                id="storeName"
                value={editForm.storeName}
                onChange={(e) => setEditForm({...editForm, storeName: e.target.value})}
                placeholder="상점명을 입력하세요"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">카테고리</Label>
              <Select value={editForm.category} onValueChange={(value) => setEditForm({...editForm, category: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="카테고리를 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="가전/가구">가전/가구</SelectItem>
                  <SelectItem value="패션/미용">패션/미용</SelectItem>
                  <SelectItem value="식료/건강">식료/건강</SelectItem>
                  <SelectItem value="컴퓨터/게임">컴퓨터/게임</SelectItem>
                  <SelectItem value="여행/스포츠">여행/스포츠</SelectItem>
                  <SelectItem value="유아동/키즈">유아동/키즈</SelectItem>
                  <SelectItem value="금융">금융</SelectItem>
                  <SelectItem value="교육">교육</SelectItem>
                  <SelectItem value="반려동물/기타">반려동물/기타</SelectItem>
                  <SelectItem value="해외직구">해외직구</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="websiteUrl">구매 링크</Label>
              <Input
                id="websiteUrl"
                value={editForm.websiteUrl}
                onChange={(e) => setEditForm({...editForm, websiteUrl: e.target.value})}
                placeholder="www.example.com 또는 전체 URL"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              취소
            </Button>
            <Button onClick={handleEditSubmit} disabled={updateDiscount.isPending}>
              {updateDiscount.isPending ? "수정 중..." : "수정하기"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scroll to Top Button */}
      {showScrollToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-20 right-4 bg-white border border-gray-300 rounded-full p-3 shadow-lg hover:shadow-xl transition-all duration-200 z-50"
        >
          <ArrowUp className="h-5 w-5 text-gray-600" />
        </button>
      )}
      
      {/* Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
}