import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import type { Discount } from '@shared/schema';
import LazyImage from '@/components/LazyImage';

export default function SearchPage() {
  const [location, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'price-low' | 'price-high'>('latest');

  // Extract search query from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get('q');
    if (query) {
      setSearchQuery(query);
    }
  }, [location]);

  // Fetch search results
  const { data: searchResults = [], isLoading, error } = useQuery<(Discount & { user?: { id: number; username: string; profileImage?: string }; distance?: number })[]>({
    queryKey: ['/api/discounts/search', searchQuery],
    enabled: !!searchQuery,
  });

  // Handle new search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Sort results
  const sortedResults = searchResults ? [...searchResults].sort((a, b) => {
    switch (sortBy) {
      case 'latest':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'popular':
        return (b.likes || 0) - (a.likes || 0);
      case 'price-low':
        return (a.discountPrice || a.originalPrice) - (b.discountPrice || b.originalPrice);
      case 'price-high':
        return (b.discountPrice || b.originalPrice) - (a.discountPrice || a.originalPrice);
      default:
        return 0;
    }
  }) : [];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ko-KR').format(price);
  };

  const calculateDiscountPercentage = (original: number, discount: number) => {
    return Math.round(((original - discount) / original) * 100);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="flex items-center p-4 space-x-3">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/')}
            className="p-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <form onSubmit={handleSearch} className="flex-1 flex space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="상품명, 매장명, 카테고리로 검색"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 w-full"
              />
            </div>
            <Button type="submit" size="sm">
              검색
            </Button>
          </form>
        </div>

        {/* Search info and filters */}
        {searchQuery && (
          <div className="px-4 pb-3">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-600">
                '<span className="font-medium">{searchQuery}</span>' 검색결과 
                <span className="font-medium text-blue-600">{searchResults.length}개</span>
              </p>
            </div>
            
            {/* Sort options */}
            <div className="flex space-x-2 overflow-x-auto">
              {[
                { key: 'latest', label: '최신순' },
                { key: 'popular', label: '인기순' },
                { key: 'price-low', label: '낮은가격순' },
                { key: 'price-high', label: '높은가격순' }
              ].map((option) => (
                <Button
                  key={option.key}
                  variant={sortBy === option.key ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSortBy(option.key as any)}
                  className="whitespace-nowrap"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {!searchQuery ? (
          // No search query
          <div className="text-center py-12">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">상품을 검색해보세요</h3>
            <p className="text-gray-600 mb-6">상품명, 매장명, 카테고리로 원하는 할인 상품을 찾아보세요</p>
          </div>
        ) : isLoading ? (
          // Loading state
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
                <div className="flex space-x-3">
                  <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          // Error state
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">검색 중 오류가 발생했습니다</p>
            <Button onClick={() => window.location.reload()}>다시 시도</Button>
          </div>
        ) : sortedResults.length === 0 ? (
          // No results
          <div className="text-center py-12">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">검색 결과가 없습니다</h3>
            <p className="text-gray-600 mb-6">다른 검색어로 다시 시도해보세요</p>
          </div>
        ) : (
          // Search results
          <div className="space-y-4">
            {sortedResults.map((discount: Discount & { user?: { id: number; username: string; profileImage?: string }; distance?: number }) => (
              <Link key={discount.id} href={`/discount/${discount.id}`}>
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex space-x-3">
                    {/* Product Image */}
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                      <img
                        src={discount.imageUrl}
                        alt={discount.title}
                        className={`w-full h-full object-cover ${discount.isDiscountEnded ? 'grayscale' : ''}`}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-medium text-gray-900 line-clamp-2 text-sm">
                          {discount.title}
                        </h3>
                        {discount.discountPrice && discount.originalPrice && (
                          <Badge variant="destructive" className="ml-2 text-xs">
                            {calculateDiscountPercentage(discount.originalPrice, discount.discountPrice)}%
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 mb-2">{discount.storeName}</p>
                      
                      <div className="flex items-center space-x-2 mb-2">
                        {discount.discountPrice ? (
                          <>
                            <span className="font-bold text-lg text-red-600">
                              {formatPrice(discount.discountPrice)}원
                            </span>
                            <span className="text-sm text-gray-400 line-through">
                              {formatPrice(discount.originalPrice)}원
                            </span>
                          </>
                        ) : (
                          <span className="font-bold text-lg text-gray-900">
                            {formatPrice(discount.originalPrice)}원
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          {discount.category}
                        </Badge>
                        
                        <div className="flex items-center space-x-3 text-xs text-gray-500">
                          {(discount.likes || 0) > 0 && (
                            <span>👍 {discount.likes || 0}</span>
                          )}
                          <span>
                            {new Date(discount.createdAt).toLocaleDateString('ko-KR', {
                              month: 'numeric',
                              day: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}