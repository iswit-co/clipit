import { useLocation, Link, useRouter } from 'wouter';
import { Home, MapPin, Bell, User, Camera, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

interface BottomNavigationProps {
  onUploadClick?: () => void;
}

export default function BottomNavigation({ onUploadClick }: BottomNavigationProps) {
  const [location, navigate] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();
  
  const isActive = (path: string) => {
    return location === path;
  };

  const handleUploadClick = () => {
    if (!isAuthenticated) {
      // 로그인하지 않은 경우 회원가입/로그인 페이지로 이동 (클라이언트 사이드 라우팅 사용)
      navigate('/signup');
      return;
    }
    
    if (onUploadClick) {
      onUploadClick();
    }
  };
  
  return (
    <nav className="fixed bottom-0 bg-white border-t shadow-lg z-40 pb-safe mobile-bottom-nav" style={{ width: '375px', maxWidth: '375px', left: '50%', transform: 'translateX(-50%)' }}>
      <div className="w-full">
        <div className="flex justify-around items-center py-2 px-1 mobile-touch-target">
          <Link href="/" className={cn(
            "flex flex-col items-center p-2 min-w-0 flex-1 transition-colors duration-150",
            isActive('/') ? "text-primary" : "text-gray-500"
          )}>
            <Home className="w-5 h-5 sm:w-6 sm:h-6" />
            <span className="text-[10px] sm:text-xs mt-1 font-medium">홈</span>
          </Link>
          
          <Link href="/nearby" className={cn(
            "flex flex-col items-center p-2 min-w-0 flex-1 transition-colors duration-150",
            isActive('/nearby') ? "text-primary" : "text-gray-500"
          )}>
            <MapPin className="w-5 h-5 sm:w-6 sm:h-6" />
            <span className="text-[10px] sm:text-xs mt-1 font-medium">근처</span>
          </Link>
          
          <div className="flex flex-col items-center relative p-2 min-w-0 flex-1">
            <button 
              className={cn(
                "rounded-full w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center -mt-4 sm:-mt-5 shadow-lg transition-all duration-150 mobile-upload-button",
                isAuthenticated 
                  ? "bg-primary text-white active:scale-95 hover:bg-primary/90" 
                  : "bg-gray-400 text-gray-200 cursor-pointer hover:bg-gray-500"
              )}
              onClick={handleUploadClick}
            >
              <Camera className={cn(
                "w-5 h-5 sm:w-6 sm:h-6",
                !isAuthenticated && "opacity-70"
              )} />
            </button>
            <span className={cn(
              "text-[10px] sm:text-xs mt-1 font-bold",
              isAuthenticated ? "text-gray-700" : "text-gray-500"
            )}>
              상품등록
            </span>
            {!isAuthenticated && (
              <div className="absolute -top-1 -right-1">
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
              </div>
            )}
          </div>
          
          <Link href="/notifications" className={cn(
            "flex flex-col items-center p-2 min-w-0 flex-1 transition-colors duration-150",
            isActive('/notifications') ? "text-primary" : "text-gray-500"
          )}>
            <Bell className="w-5 h-5 sm:w-6 sm:h-6" />
            <span className="text-[10px] sm:text-xs mt-1 font-medium">알림</span>
          </Link>
          
          <Link href="/profile" className={cn(
            "flex flex-col items-center p-2 min-w-0 flex-1 transition-colors duration-150",
            isActive('/profile') ? "text-primary" : "text-gray-500"
          )}>
            <User className="w-5 h-5 sm:w-6 sm:h-6" />
            <span className="text-[10px] sm:text-xs mt-1 font-medium">마이</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
