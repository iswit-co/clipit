import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, X, Filter } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import LazyImage from './LazyImage';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Discount {
  id: number;
  title: string;
  description: string;
  originalPrice: number;
  discountPrice: number;
  discountPercentage: number;
  category: string;
  storeName: string;
  imageUrl: string;
  distance?: number;
}

const SearchModal = ({ isOpen, onClose }: SearchModalProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [showFilters, setShowFilters] = useState(false);

  const categories = [
    { id: 'all', name: '전체' },
    { id: 'electronics-furniture', name: '가전/가구' },
    { id: 'fashion-beauty', name: '패션/미용' },
    { id: 'food-health', name: '식료/건강' },
    { id: 'computer-games', name: '컴퓨터/게임' },
    { id: 'travel-sports', name: '여행/스포츠' },
    { id: 'kids', name: '유아동/키즈' },
    { id: 'international', name: '해외직구' }
  ];

  const sortOptions = [
    { id: 'latest', name: '최신순' },
    { id: 'popular', name: '인기순' },
    { id: 'price', name: '가격순' }
  ];

  // 검색 API 호출
  const { data: searchResults = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/search/discounts', searchQuery, sortBy, selectedCategory],
    enabled: searchQuery.length > 0,
    queryFn: async () => {
      const params = new URLSearchParams({
        q: searchQuery,
        sortBy,
        ...(selectedCategory !== 'all' && { category: selectedCategory })
      });
      
      console.log('[검색] API 요청:', `/api/search/discounts?${params}`);
      const response = await fetch(`/api/search/discounts?${params}`);
      if (!response.ok) throw new Error('검색에 실패했습니다');
      const data = await response.json();
      console.log('[검색] 응답 데이터:', data);
      return data;
    }
  });

  // 검색어 입력 시 자동 검색
  useEffect(() => {
    if (searchQuery.length > 0) {
      const timeoutId = setTimeout(() => {
        refetch();
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [searchQuery, refetch]);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (searchQuery) refetch();
  };

  const handleSortSelect = (sortId: string) => {
    setSortBy(sortId);
    if (searchQuery) refetch();
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ko-KR').format(price);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="p-0 max-w-full h-full overflow-hidden [&>button]:hidden">
        <div className="flex flex-col h-full">
          {/* 검색 헤더 */}
          <div className="bg-primary border-b p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="검색어를 입력하세요"
                  className="w-full pl-10 pr-4"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="p-2"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2 mb-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4 mr-1" />
                필터
              </Button>
              {searchQuery && (
                <span className="text-sm text-gray-500">
                  {searchResults.length}개의 검색결과
                </span>
              )}
            </div>

            {/* 필터 옵션 */}
            {showFilters && (
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium mb-2">카테고리</h4>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => (
                      <Button
                        key={category.id}
                        variant={selectedCategory === category.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleCategorySelect(category.id)}
                        className="text-xs"
                      >
                        {category.name}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">정렬</h4>
                  <div className="flex gap-2">
                    {sortOptions.map((option) => (
                      <Button
                        key={option.id}
                        variant={sortBy === option.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleSortSelect(option.id)}
                        className="text-xs"
                      >
                        {option.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 검색 결과 */}
          <div className="flex-1 overflow-y-auto p-4">
            {!searchQuery ? (
              <div className="text-center text-gray-500 mt-20">
                <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>검색어를 입력해주세요</p>
              </div>
            ) : isLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="space-y-4">
                {searchResults.map((item: Discount) => (
                  <Link key={item.id} href={`/discount/${item.id}`}>
                    <div 
                      className="bg-white rounded-lg p-4 shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
                      onClick={onClose}
                    >
                      <div className="flex gap-3">
                        <div className="relative w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = '/placeholder-image.png';
                            }}
                          />
                          <div className="absolute top-1 right-1 bg-red-500 text-white text-xs font-bold px-1 py-0.5 rounded">
                            {item.discountPercentage}%
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
                            {item.title}
                          </h3>
                          
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {item.storeName}
                            </Badge>
                            <span className="text-xs text-gray-500">{item.category}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-bold text-red-600">
                              {formatPrice(item.discountPrice)}원
                            </span>
                            <span className="text-sm text-gray-400 line-through">
                              {formatPrice(item.originalPrice)}원
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-500 mt-20">
                <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>검색 결과가 없습니다</p>
                <p className="text-sm mt-2">다른 검색어로 시도해보세요</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SearchModal;