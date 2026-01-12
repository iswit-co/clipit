import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, Download, Bell, X } from 'lucide-react';

interface PWAStatusProps {
  className?: string;
}

export default function PWAStatus({ className = "" }: PWAStatusProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
  const { toast } = useToast();

  useEffect(() => {
    // 온라인/오프라인 상태 감지
    const handleOnline = () => {
      setIsOnline(true);
      toast({
        title: "연결 복구됨",
        description: "인터넷 연결이 복구되었습니다.",
      });
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast({
        title: "오프라인 모드",
        description: "인터넷 연결이 끊어졌습니다. 일부 기능이 제한될 수 있습니다.",
        variant: "destructive",
      });
    };

    // PWA 설치 프롬프트 감지
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // 앱이 이미 설치되지 않은 경우에만 배너 표시
      if (!isInstalled) {
        setTimeout(() => setShowInstallBanner(true), 10000); // 10초 후 표시
      }
    };

    // 앱 설치 완료 감지
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstallBanner(false);
      setDeferredPrompt(null);
      toast({
        title: "앱 설치 완료",
        description: "CLIPIT이 기기에 성공적으로 설치되었습니다.",
      });
    };

    // 이벤트 리스너 등록
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // 이미 설치된 앱인지 확인
    if (window.matchMedia('(display-mode: standalone)').matches || 
        (window.navigator as any).standalone === true) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [toast, isInstalled]);

  // 앱 설치 실행
  const handleInstallApp = async () => {
    if (!deferredPrompt) return;

    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('사용자가 앱 설치를 승인했습니다');
      } else {
        console.log('사용자가 앱 설치를 취소했습니다');
      }
      
      setDeferredPrompt(null);
      setShowInstallBanner(false);
    } catch (error) {
      console.error('앱 설치 중 오류:', error);
      toast({
        title: "설치 오류",
        description: "앱 설치 중 문제가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  // 알림 권한 요청
  const requestNotificationPermission = async () => {
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        
        if (permission === 'granted') {
          toast({
            title: "알림 권한 허용됨",
            description: "이제 할인 알림을 받을 수 있습니다.",
          });
          
          // 푸시 알림 구독
          if ('serviceWorker' in navigator && 'PushManager' in window) {
            const registration = await navigator.serviceWorker.ready;
            // 푸시 구독 로직은 백엔드 설정에 따라 구현
          }
        } else {
          toast({
            title: "알림 권한 거부됨",
            description: "설정에서 알림 권한을 허용할 수 있습니다.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('알림 권한 요청 오류:', error);
    }
  };

  return (
    <div className={`pwa-status-container ${className}`}>
      {/* 오프라인 상태 표시 */}
      {!isOnline && (
        <Alert className="alert mb-1 mx-0 border-amber-200 bg-amber-50 py-2 px-3 rounded-lg">
          <WifiOff className="h-3 w-3 text-amber-600 flex-shrink-0" />
          <AlertDescription className="alert-description text-amber-800 text-xs leading-tight">
            오프라인 상태입니다. 일부 기능이 제한될 수 있습니다.
          </AlertDescription>
        </Alert>
      )}

      {/* 앱 설치 배너 */}
      {showInstallBanner && deferredPrompt && !isInstalled && (
        <Alert className="alert mb-1 mx-0 border-blue-200 bg-blue-50 py-2 px-3 rounded-lg">
          <Download className="h-3 w-3 text-blue-600 flex-shrink-0 mt-0.5" />
          <AlertDescription className="alert-description text-blue-800 text-xs">
            <div className="flex flex-col gap-1.5">
              <span className="leading-tight">CLIPIT을 홈 화면에 추가하여 더 빠르게 이용하세요!</span>
              <div className="flex gap-1.5">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleInstallApp}
                  className="text-blue-600 border-blue-300 hover:bg-blue-100 h-6 px-2 text-xs touch-feedback"
                >
                  설치
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => setShowInstallBanner(false)}
                  className="text-blue-600 hover:bg-blue-100 h-6 px-1.5 touch-feedback"
                >
                  <X className="h-2.5 w-2.5" />
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* 알림 권한 요청 */}
      {notificationPermission === 'default' && (
        <Alert className="alert notification-banner mb-1 mx-0 border-green-200 bg-green-50 py-2 px-3 rounded-lg">
          <Bell className="h-3 w-3 text-green-600 flex-shrink-0 mt-0.5" />
          <AlertDescription className="alert-description text-green-800 text-xs">
            <div className="flex flex-col gap-1.5">
              <span className="leading-tight">할인 알림을 받으려면 알림 권한을 허용해주세요.</span>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={requestNotificationPermission}
                className="text-green-600 border-green-300 hover:bg-green-100 h-6 px-2 text-xs w-fit touch-feedback"
              >
                허용
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* 연결 상태 표시 (개발용) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-4 left-4 z-50">
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${
            isOnline 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? '온라인' : '오프라인'}
          </div>
        </div>
      )}
    </div>
  );
}