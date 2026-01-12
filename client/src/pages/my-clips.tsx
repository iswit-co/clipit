import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { ChevronLeft, Heart, Trash2, Eye, User } from "lucide-react";
import { Link } from "wouter";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UserUpload {
  id: number;
  title: string;
  imageUrl: string;
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  likes: number;
  createdAt: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

interface SavedDiscount {
  id: number;
  title: string;
  imageUrl: string;
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage: number;
  category: string;
  description: string;
}

export default function MyClips() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'uploads' | 'saved'>('uploads');
  const { toast } = useToast();

  // Fetch user uploads
  const { data: uploads = [], isLoading: uploadsLoading } = useQuery<UserUpload[]>({
    queryKey: ['/api/user/uploads'],
    enabled: isAuthenticated,
  });

  // Fetch saved discounts
  const { data: savedDiscounts = [], isLoading: savedLoading, refetch: refetchSaved } = useQuery<SavedDiscount[]>({
    queryKey: ['/api/user/saved'],
    enabled: isAuthenticated,
  });

  // Delete saved discount mutation
  const deleteSavedDiscountMutation = useMutation({
    mutationFn: async (discountId: number) => {
      const response = await fetch(`/api/user/unsave-discount/${discountId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete saved discount: ${errorText}`);
      }
      return { success: true };
    },
    onSuccess: (_, discountId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/saved'] });
      refetchSaved();
      toast({ title: "삭제 완료", description: "저장한 할인이 삭제되었습니다." });
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({ title: "삭제 실패", description: "다시 시도해주세요.", variant: "destructive" });
    },
  });

  const handleDeleteSavedDiscount = (discountId: number, title: string) => {
    if (confirm(`"${title}" 상품을 저장 목록에서 삭제하시겠습니까?`)) {
      deleteSavedDiscountMutation.mutate(discountId);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ko-KR').format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateDiscount = (original: number, discounted: number) => {
    return Math.round(((original - discounted) / original) * 100);
  };

  if (!isAuthenticated) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-600 mb-4">로그인이 필요합니다.</p>
        <Link href="/login" className="text-blue-600 underline">로그인하기</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="flex items-center justify-between p-4">
          <Link href="/profile" className="p-1">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-lg font-bold">나의 CLIP</h1>
          <div className="w-8"></div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('uploads')}
            className={`flex-1 py-3 text-center font-medium ${
              activeTab === 'uploads'
                ? 'text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-500'
            }`}
          >
            내 업로드 ({uploads.length})
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 py-3 text-center font-medium ${
              activeTab === 'saved'
                ? 'text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-500'
            }`}
          >
            저장한 할인 ({savedDiscounts.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {activeTab === 'uploads' && (
          <div>
            {uploadsLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">로딩 중...</p>
              </div>
            ) : uploads.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 mb-4">아직 업로드한 상품이 없습니다</p>
                <Link href="/upload" className="bg-purple-600 text-white px-6 py-2 rounded-lg">
                  첫 상품 업로드하기
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {uploads.map((upload) => (
                  <Link 
                    key={upload.id} 
                    href={`/discount/${upload.id}`}
                    className="bg-white rounded-lg border p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex gap-3">
                      <img
                        src={upload.imageUrl}
                        alt={upload.title}
                        className={`w-20 h-20 object-cover rounded-lg ${upload.isDiscountEnded ? 'grayscale' : ''}`}
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                          {upload.title}
                        </h3>
                        <p className="text-sm text-gray-600 mb-2">{upload.storeName}</p>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-lg font-bold text-red-600">
                              {formatPrice(upload.discountPrice)}원
                            </span>
                            <span className="text-sm text-gray-500 line-through ml-2">
                              {formatPrice(upload.originalPrice)}원
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Heart className="w-4 h-4" />
                            {upload.likes}
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-400">
                            {formatDate(upload.createdAt)}
                          </span>
                          {upload.isDiscountEnded && (
                            <span className="bg-red-100 text-red-600 px-2 py-1 rounded-full text-xs">
                              할인 종료
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div>
            {savedLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">로딩 중...</p>
              </div>
            ) : savedDiscounts.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 mb-4">저장한 할인이 없습니다</p>
                <Link href="/" className="bg-purple-600 text-white px-6 py-2 rounded-lg">
                  할인 상품 둘러보기
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {savedDiscounts.map((discount) => (
                  <div 
                    key={discount.id}
                    className="bg-white rounded-lg border p-4 relative"
                  >
                    <button
                      onClick={() => handleDeleteSavedDiscount(discount.id, discount.title)}
                      className="absolute top-2 right-2 p-1 text-red-500 hover:bg-red-50 rounded"
                      disabled={deleteSavedDiscountMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    <Link href={`/discount/${discount.id}`} className="block">
                      <div className="flex gap-3">
                        <div className="relative">
                          <img
                            src={discount.imageUrl}
                            alt={discount.title}
                            className={`w-20 h-20 object-cover rounded-lg ${discount.isDiscountEnded ? 'grayscale' : ''}`}
                          />
                          <div className="absolute top-1 left-1 bg-red-500 text-white px-1.5 py-0.5 rounded text-xs font-bold">
                            {discount.discountPercentage || calculateDiscount(discount.originalPrice, discount.discountPrice)}%
                          </div>
                        </div>
                        <div className="flex-1 pr-8">
                          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                            {discount.title}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">{discount.storeName}</p>
                          <div className="mb-2">
                            <span className="text-lg font-bold text-red-600">
                              {formatPrice(discount.discountPrice)}원
                            </span>
                            <span className="text-sm text-gray-500 line-through ml-2">
                              {formatPrice(discount.originalPrice)}원
                            </span>
                          </div>
                          <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                            {discount.category}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}