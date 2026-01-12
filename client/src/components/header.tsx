import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { Search, Camera, ArrowLeft, TrendingUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import SearchModal from './search-modal';

interface HeaderProps {
  title?: string;
  showBackButton?: boolean;
  showSearchBar?: boolean;
  onMoreCategoriesClick?: () => void;
}

const categories = [
  { name: '홈', path: '/' },
  { name: '가전/가구', path: '/category/electronics-furniture' },
  { name: '패션/미용', path: '/category/fashion-beauty' },
  { name: '식료/건강', path: '/category/food-health' },
  { name: '컴퓨터/게임', path: '/category/computer-games' },
  { name: '여행/스포츠', path: '/category/travel-sports' },
  { name: '유아동/키즈', path: '/category/kids' },
  { name: '금융', path: '/category/finance' },
  { name: '교육', path: '/category/education' },
  { name: '반려동물/기타', path: '/category/pets-other' },
  { name: '해외직구', path: '/category/international' },
];



export default function Header({ title, showBackButton = false, showSearchBar = false, onMoreCategoriesClick }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentKeywordIndex, setCurrentKeywordIndex] = useState(0);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const categoryScrollerRef = useRef<HTMLDivElement>(null);
  const [, navigate] = useLocation();
  const [location] = useLocation();
  
  // 터치 스와이프 관련 상태
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // 실시간 검색순위 데이터
  const trendingKeywords = [
    '아이패드 할인',
    '삼성 갤럭시',
    '노트북 세일',
    '에어팟 프로',
    '스타벅스 쿠폰',
    '나이키 운동화',
    '맥북 할인',
    '아이폰 케이스',
    '화장품 세트',
    '배달 할인쿠폰'
  ];

  // 실시간 검색순위 자동 변경
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentKeywordIndex((prev) => (prev + 1) % trendingKeywords.length);
    }, 3000); // 3초마다 변경

    return () => clearInterval(interval);
  }, []);
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchModalOpen(true);
  };

  const handleSearchButtonClick = () => {
    setIsSearchModalOpen(true);
  };
  

  
  const handleBackClick = () => {
    window.history.back();
  };

  // 터치 스와이프 이벤트 핸들러
  const handleMouseDown = (e: React.MouseEvent) => {
    if (categoryScrollerRef.current) {
      setIsDragging(true);
      setStartX(e.pageX - categoryScrollerRef.current.offsetLeft);
      setScrollLeft(categoryScrollerRef.current.scrollLeft);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (categoryScrollerRef.current) {
      setIsDragging(true);
      setStartX(e.touches[0].pageX - categoryScrollerRef.current.offsetLeft);
      setScrollLeft(categoryScrollerRef.current.scrollLeft);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !categoryScrollerRef.current) return;
    e.preventDefault();
    const x = e.pageX - categoryScrollerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    categoryScrollerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !categoryScrollerRef.current) return;
    e.preventDefault();
    const x = e.touches[0].pageX - categoryScrollerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    categoryScrollerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };
  
  useEffect(() => {
    const categoryScroller = categoryScrollerRef.current;
    if (categoryScroller) {
      const activeCategory = categories.find(cat => cat.path === location);
      if (activeCategory) {
        const activeCategoryIndex = categories.indexOf(activeCategory);
        const scrollPosition = activeCategoryIndex * 80; // Approximate width of each category
        categoryScroller.scrollTo({ left: scrollPosition - 100, behavior: 'smooth' });
      }
    }
  }, [location]);


  
  return (
    <header className="bg-primary fixed top-0 z-50 shadow-sm mobile-header" style={{ width: '375px', maxWidth: '375px', overflow: 'hidden' }}>
      <div className="w-full pl-3 pr-3">
        <div className="flex items-center py-2">
          {showBackButton && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="mr-2 text-white p-1 sm:p-2"
              onClick={handleBackClick}
            >
              <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </Button>
          )}
          
          {title && !showSearchBar ? (
            <h1 className="text-white text-base sm:text-lg font-medium flex-1 text-center truncate">
              {title}
            </h1>
          ) : (
            <div className="relative flex-1" onClick={handleSearchButtonClick}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <div
                className="w-full pl-10 pr-4 py-2 rounded-full text-xs sm:text-sm bg-white border border-gray-200 cursor-pointer text-gray-500 mobile-search-bar"
              >
                {`${currentKeywordIndex + 1}. ${trendingKeywords[currentKeywordIndex]}`}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Navigation - Mobile Optimized */}
      <div className="bg-white border-b" style={{ overflow: 'hidden' }}>
        <div className="w-full pl-3 pr-3">
          <div 
            className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing select-none" 
            ref={categoryScrollerRef} 
            style={{ scrollBehavior: 'smooth' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="flex py-2 gap-1 min-w-max">
              {categories.map((category) => (
                <Link 
                  key={category.name}
                  href={category.path}
                  className={`px-2 sm:px-3 py-1.5 text-center text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap flex-shrink-0 transition-colors duration-150 pointer-events-auto ${
                    location === category.path ? 'bg-primary/10 text-primary' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                  onClick={(e) => {
                    if (isDragging) {
                      e.preventDefault();
                    }
                  }}
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Search Modal */}
      <SearchModal 
        isOpen={isSearchModalOpen} 
        onClose={() => setIsSearchModalOpen(false)} 
      />
    </header>
  );
}
