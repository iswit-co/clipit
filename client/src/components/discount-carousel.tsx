import { useState, useEffect, useRef } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface FeaturedDiscount {
  id: number;
  title: string;
  brandName: string;
  brandLogo: string;
  imageUrl: string;
  discountPercentage: number;
  startDate: string;
  endDate: string;
}

interface DiscountCarouselProps {
  featuredDiscounts: FeaturedDiscount[] | undefined;
  isLoading: boolean;
}

export default function DiscountCarousel({ featuredDiscounts, isLoading }: DiscountCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const autoPlayRef = useRef<number | null>(null);
  
  const totalSlides = featuredDiscounts?.length || 0;
  
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };
  
  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };
  
  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 5000);
  };
  
  useEffect(() => {
    if (isAutoPlaying && totalSlides > 0) {
      autoPlayRef.current = window.setInterval(() => {
        nextSlide();
      }, 5000);
    }
    
    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
      }
    };
  }, [isAutoPlaying, totalSlides]);
  
  if (isLoading) {
    return (
      <div className="relative mb-6">
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }
  
  if (!featuredDiscounts || featuredDiscounts.length === 0) {
    return null;
  }
  
  return (
    <div className="relative mb-3">
      {/* Carousel slides */}
      <div className="relative overflow-hidden h-44">
        {featuredDiscounts.map((discount, index) => (
          <div 
            key={discount.id}
            className={`absolute inset-0 transition-opacity duration-500 ${
              index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            <div className="relative h-full">
              <img 
                src={discount.imageUrl} 
                alt={discount.title} 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-pink-600/70 to-transparent flex items-center">
                <div className="text-white p-4">
                  <img src={discount.brandLogo} alt={discount.brandName} className="w-32 mb-2 object-contain" />
                  <div className="text-lg font-bold">S/A/L/E</div>
                  <div className="text-lg font-bold">
                    {discount.title} {discount.discountPercentage}%
                  </div>
                  <div className="text-sm">
                    {new Date(discount.startDate).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}부터 
                    {new Date(discount.endDate).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}까지
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation buttons */}
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute left-1 top-1/2 transform -translate-y-1/2 z-20 text-white bg-black/30 rounded-full h-8 w-8"
        onClick={(e) => {
          e.preventDefault();
          prevSlide();
        }}
      >
        <ChevronLeft className="h-5 w-5" />
      </Button>
      
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute right-1 top-1/2 transform -translate-y-1/2 z-20 text-white bg-black/30 rounded-full h-8 w-8"
        onClick={(e) => {
          e.preventDefault();
          nextSlide();
        }}
      >
        <ChevronRight className="h-5 w-5" />
      </Button>

      {/* Carousel indicators */}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center space-x-1 z-20">
        {featuredDiscounts.map((_, index) => (
          <button
            key={index}
            className={`carousel-indicator h-1.5 ${
              index === currentSlide ? 'w-4 bg-primary' : 'w-1.5 bg-white bg-opacity-60'
            } rounded-full`}
            onClick={() => goToSlide(index)}
          />
        ))}
      </div>
    </div>
  );
}
