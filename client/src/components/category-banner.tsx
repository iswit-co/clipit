import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryBanner {
  id: number;
  title: string;
  imageUrl: string;
  backgroundColor?: string;
  category: string;
  isActive: boolean;
}

interface CategoryBannerProps {
  categorySlug: string;
}

export default function CategoryBanner({ categorySlug }: CategoryBannerProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Fetch category-specific banners from API
  const { data: banners = [] } = useQuery<CategoryBanner[]>({
    queryKey: ['/api/banners/category', categorySlug],
    queryFn: () => fetch(`/api/banners/category/${categorySlug}`).then(res => res.json()),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!categorySlug,
  });

  // Filter for active banners only
  const categoryBanners = banners.filter(banner => banner.isActive);

  useEffect(() => {
    if (categoryBanners.length === 0) return;
    
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % categoryBanners.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [categoryBanners.length]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + categoryBanners.length) % categoryBanners.length);
  };

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % categoryBanners.length);
  };

  // Don't render if no banners
  if (categoryBanners.length === 0) {
    return null;
  }

  return (
    <div className="relative mx-4 mb-3 rounded-lg overflow-hidden">
      <div className="relative h-36 overflow-hidden">
        {categoryBanners.map((banner, index) => (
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
                  <h3 className="text-lg font-bold text-white">{banner.title}</h3>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Navigation and Dots - only show if multiple banners */}
      {categoryBanners.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="sm"
            className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20"
            onClick={goToPrevious}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20"
            onClick={goToNext}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          {/* Dots indicator */}
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-2">
            {categoryBanners.map((_, index) => (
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