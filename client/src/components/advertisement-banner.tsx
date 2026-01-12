import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';

interface AdBanner {
  id: number;
  title: string;
  imageUrl: string;
  backgroundColor?: string;
  category: string;
  isActive: boolean;
}

export default function AdvertisementBanner() {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Fetch active banners from API
  const { data: banners = [] } = useQuery<AdBanner[]>({
    queryKey: ['/api/banners'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Filter for home page banners only
  const adBanners = banners.filter(banner => 
    banner.category === 'home' || banner.category === 'main' || banner.category === 'advertisement'
  );

  useEffect(() => {
    if (adBanners.length === 0) return;
    
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % adBanners.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [adBanners.length]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + adBanners.length) % adBanners.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % adBanners.length);
  };

  // Function to determine text color based on background
  const getTextColor = (backgroundColor?: string) => {
    if (!backgroundColor) return 'text-white';
    
    // Remove # if present
    const hex = backgroundColor.replace('#', '');
    
    // Convert to RGB
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    
    // Return dark text for light backgrounds, light text for dark backgrounds
    return luminance > 0.5 ? 'text-gray-900' : 'text-white';
  };

  // Don't render if no banners
  if (adBanners.length === 0) {
    return null;
  }

  return (
    <div className="relative mx-4 mb-3 rounded-lg overflow-hidden">
      <div className="relative h-36 overflow-hidden">
        {adBanners.map((banner, index) => {
          const textColor = getTextColor(banner.backgroundColor);
          return (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-transform duration-500 ease-in-out ${
                index === currentSlide ? 'translate-x-0' : 
                index < currentSlide ? '-translate-x-full' : 'translate-x-full'
              }`}
            >
              <div className="h-full w-full relative overflow-hidden">
                {banner.imageUrl ? (
                  <img 
                    src={banner.imageUrl} 
                    alt={banner.title} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div 
                    className="h-full w-full flex items-center justify-center"
                    style={{ 
                      backgroundColor: banner.backgroundColor || '#4F46E5',
                      background: banner.backgroundColor ? banner.backgroundColor : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                    }}
                  >
                    <h3 className={`text-lg font-bold ${textColor}`}>{banner.title}</h3>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation and Dots - only show if multiple banners */}
      {adBanners.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="sm"
            className={`absolute left-2 top-1/2 transform -translate-y-1/2 hover:bg-white/20 ${getTextColor(adBanners[currentSlide]?.backgroundColor)}`}
            onClick={goToPrevious}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className={`absolute right-2 top-1/2 transform -translate-y-1/2 hover:bg-white/20 ${getTextColor(adBanners[currentSlide]?.backgroundColor)}`}
            onClick={goToNext}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex space-x-2">
            {adBanners.map((_, index) => (
              <button
                key={index}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === currentSlide ? 'bg-white' : 'bg-white/50'
                }`}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}