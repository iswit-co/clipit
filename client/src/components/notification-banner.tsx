import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NotificationBannerProps {
  onClose: () => void;
}

export default function NotificationBanner({ onClose }: NotificationBannerProps) {
  return (
    <div className="bg-secondary mx-4 rounded-xl mb-4 relative overflow-hidden">
      <Button 
        variant="ghost" 
        size="icon"
        className="absolute right-2 top-2 text-white h-5 w-5 p-0"
        onClick={onClose}
        aria-label="닫기"
      >
        <X className="h-3 w-3" />
      </Button>
      <div className="p-3 text-white text-center">
        <span className="text-lg font-bold">💰 오늘만! 특가 득템 놓치면 후회 💰</span>
      </div>
    </div>
  );
}
