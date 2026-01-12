import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onFinish, 300); // 페이드아웃 애니메이션 시간
    }, 2500); // 2.5초 후 사라짐

    return () => clearTimeout(timer);
  }, [onFinish]);

  if (!isVisible) return null;

  return (
    <div className={`fixed inset-0 bg-white z-50 flex flex-col items-center justify-center transition-opacity duration-300 ${!isVisible ? 'opacity-0' : 'opacity-100'}`}>
      {/* 로고 아이콘 */}
      <div className="mb-6">
        <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg animate-pulse">
          <span className="text-white font-bold text-sm animate-bounce" style={{ animationDelay: '0.5s' }}>CLIPIT</span>
        </div>
      </div>

      {/* 서브 텍스트 */}
      <p className="text-gray-600 text-lg font-medium tracking-wide">
        지혜로운 쇼핑의 규칙
      </p>

      {/* 로딩 애니메이션 */}
      <div className="mt-8">
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  );
}