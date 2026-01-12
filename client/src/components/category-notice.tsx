import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Announcement } from '@shared/schema';

interface CategoryNoticeProps {
  categorySlug: string;
}

export default function CategoryNotice({ categorySlug }: CategoryNoticeProps) {
  const [expandedNoticeId, setExpandedNoticeId] = useState<number | null>(null);
  
  // Fetch announcements from API
  const { data: announcements = [] } = useQuery<Announcement[]>({
    queryKey: ['/api/announcements'],
  });

  // Filter visible announcements
  const visibleAnnouncements = announcements.filter(announcement => announcement.isVisible);

  if (visibleAnnouncements.length === 0) {
    return null;
  }

  const formatDate = (dateValue: any): string => {
    try {
      let date: Date;
      
      console.log('날짜 데이터 디버깅:', dateValue, typeof dateValue);
      
      // Firestore Timestamp 처리 (_seconds 속성 사용)
      if (dateValue && typeof dateValue === 'object' && dateValue._seconds) {
        date = new Date(dateValue._seconds * 1000);
      }
      // seconds 속성이 있는 경우
      else if (dateValue && typeof dateValue === 'object' && dateValue.seconds) {
        date = new Date(dateValue.seconds * 1000);
      }
      // toDate 메서드가 있는 경우 (Firestore Timestamp)
      else if (dateValue && typeof dateValue.toDate === 'function') {
        date = dateValue.toDate();
      }
      // 일반 Date 객체나 문자열
      else {
        date = new Date(dateValue);
      }
      
      // 유효한 날짜인지 확인
      if (isNaN(date.getTime())) {
        console.warn('유효하지 않은 날짜:', dateValue);
        return new Date().toLocaleDateString('ko-KR'); // 현재 날짜로 fallback
      }
      
      return date.toLocaleDateString('ko-KR');
    } catch (error) {
      console.warn('날짜 형식 오류:', error, dateValue);
      return new Date().toLocaleDateString('ko-KR'); // 현재 날짜로 fallback
    }
  };

  return (
    <div className="mb-3">
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {/* 헤더 */}
        <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
          <h3 className="text-xs font-semibold text-gray-800">📢 공지사항</h3>
        </div>
        
        {/* 공지사항 목록 */}
        <div className="divide-y divide-gray-100">
          {visibleAnnouncements.map((announcement, index) => (
            <div key={announcement.id}>
              <div 
                className="px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setExpandedNoticeId(
                  expandedNoticeId === announcement.id ? null : announcement.id
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 flex-1">
                    <span className="text-xs font-medium text-gray-500 min-w-[16px]">
                      {index + 1}.
                    </span>
                    <div className="flex items-center space-x-1 flex-1">
                      {announcement.priority === 'important' && (
                        <span className="inline-block w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                      )}
                      <h4 className="text-xs font-medium text-gray-900 truncate">
                        {announcement.title}
                      </h4>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-xs text-gray-400 hidden sm:block">
                      {formatDate(announcement.createdAt)}
                    </span>
                    {expandedNoticeId === announcement.id ? (
                      <ChevronUp className="h-3 w-3 text-gray-400" />
                    ) : (
                      <ChevronDown className="h-3 w-3 text-gray-400" />
                    )}
                  </div>
                </div>
                
                {/* 확장된 내용 */}
                {expandedNoticeId === announcement.id && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">
                      {announcement.content}
                    </p>
                    <span className="text-xs text-gray-400 block mt-1 sm:hidden">
                      {formatDate(announcement.createdAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}