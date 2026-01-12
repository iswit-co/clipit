import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TrendingUp, Clock } from 'lucide-react';
import { useLocation } from 'wouter';

interface TrendingKeyword {
  rank: number;
  keyword: string;
  isNew?: boolean;
  isRising?: boolean;
  priority?: number;
}

interface SearchTerm {
  id: number;
  term: string;
  category: string;
  priority: number;
  isActive: boolean;
  clickCount?: number;
  createdAt: string;
}

export default function TrendingKeywords() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // API에서 검색어 데이터 가져오기
  const { data: searchTerms = [], isLoading } = useQuery<SearchTerm[]>({
    queryKey: ['/api/search-terms/popular'],
    queryFn: async () => {
      const response = await fetch('/api/search-terms/popular?limit=10');
      if (!response.ok) throw new Error('Failed to fetch search terms');
      return response.json();
    },
    refetchInterval: 30000, // 30초마다 업데이트
  });

  // 검색어 클릭 카운트 증가 mutation
  const incrementClickMutation = useMutation({
    mutationFn: async (term: string) => {
      const response = await fetch('/api/search-terms/increment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term })
      });
      if (!response.ok) throw new Error('Failed to increment click count');
      return response.json();
    },
    onSuccess: () => {
      // 검색어 데이터 새로고침
      queryClient.invalidateQueries({ queryKey: ['/api/search-terms/popular'] });
    }
  });

  // 검색어 클릭 핸들러
  const handleKeywordClick = (keyword: string) => {
    // 클릭 카운트 증가
    incrementClickMutation.mutate(keyword);
    
    // 검색 페이지로 이동
    setLocation(`/search?q=${encodeURIComponent(keyword)}`);
  };

  // 사용자 행동 기반 자동 순위 시스템 (클릭 수로 정렬)
  const trendingKeywords: TrendingKeyword[] = searchTerms
    .filter(term => term.isActive)
    .sort((a, b) => {
      // 클릭 수 기반으로 자동 순위 결정
      const aClicks = a.clickCount || 0;
      const bClicks = b.clickCount || 0;
      
      if (aClicks !== bClicks) {
        return bClicks - aClicks; // 클릭 수가 많을수록 상위
      }
      
      // 클릭 수가 같으면 최근 생성된 순으로
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 10)
    .map((term, index) => ({
      rank: index + 1,
      keyword: term.term,
      isNew: (term.clickCount || 0) === 0, // 아직 클릭되지 않은 키워드는 NEW
      isRising: (term.clickCount || 0) >= 5, // 5회 이상 클릭되면 HOT
      priority: term.priority,
      clickCount: term.clickCount || 0
    }));

  // 관리자 검색어만 표시 (기본 검색어 제거)
  const currentKeywords = trendingKeywords;

  useEffect(() => {
    // 1초마다 시간 업데이트
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timeInterval);
    };
  }, []);

  const formatTime = (date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-pink-500 rounded-lg flex items-center justify-center mr-3">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">실시간 검색어</h3>
            <p className="text-xs text-gray-500">지금 가장 많이 검색되는 키워드</p>
          </div>
        </div>
        <div className="flex items-center text-xs text-gray-500">
          <Clock className="w-3 h-3 mr-1" />
          {formatTime(currentTime)} 기준
        </div>
      </div>

      <div className="space-y-2">
        {currentKeywords.length === 0 ? (
          <div className="text-center py-4 text-gray-500">
            <p>관리자가 등록한 검색어가 없습니다.</p>
          </div>
        ) : (
          currentKeywords.slice(0, 5).map((item) => (
          <div 
            key={`${item.rank}-${item.keyword}`} 
            className="flex items-center justify-between py-1 group hover:bg-gray-50 rounded-lg px-2 cursor-pointer transition-colors"
            onClick={() => handleKeywordClick(item.keyword)}
          >
            <div className="flex items-center">
              <span className={`text-sm font-bold w-4 text-center ${
                item.rank <= 3 ? 'text-red-500' : 'text-gray-500'
              }`}>
                {item.rank}
              </span>
              <span className="ml-3 text-sm text-gray-800 group-hover:text-primary">
                {item.keyword}
              </span>
            </div>
            <div className="flex items-center space-x-1">
              {item.isNew && (
                <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                  NEW
                </span>
              )}
              {item.isRising && (
                <span className="bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                  HOT
                </span>
              )}
            </div>
          </div>
          ))
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100">
        <button className="w-full text-center text-xs text-gray-500 hover:text-primary transition-colors">
          더보기 ▼
        </button>
      </div>
    </div>
  );
}