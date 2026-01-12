import { useState, useEffect } from 'react';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  onLoad?: () => void;
  onError?: () => void;
  onClick?: () => void;
}

export default function LazyImage({ 
  src, 
  alt, 
  className = '', 
  loading = 'lazy',
  onLoad,
  onError,
  onClick
}: LazyImageProps) {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fallbackImages = [
    'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1560472355-536de3962603?w=400&h=300&fit=crop',
    'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    'https://via.placeholder.com/400x300/f3f4f6/9ca3af?text=이미지+로딩+중'
  ];

  useEffect(() => {
    const loadImage = async () => {
      setIsLoading(true);
      setHasError(false);
      
      // Try original image first
      if (src) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = src;
          });
          
          setImageSrc(src);
          setIsLoading(false);
          onLoad?.();
          return;
        } catch (error) {
          console.log('Original image failed:', src);
        }
      }
      
      // Try fallback images
      for (const fallbackSrc of fallbackImages) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = fallbackSrc;
          });
          
          setImageSrc(fallbackSrc);
          setIsLoading(false);
          onLoad?.();
          return;
        } catch (error) {
          console.log('Fallback image failed:', fallbackSrc);
        }
      }
      
      // All images failed
      setHasError(true);
      setIsLoading(false);
      onError?.();
    };

    loadImage();
  }, [src, onLoad, onError]);

  if (isLoading) {
    return (
      <div className={`bg-gray-100 animate-pulse flex items-center justify-center ${className}`}>
        <div className="text-gray-400 text-sm">로딩 중...</div>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className={`bg-gray-100 flex items-center justify-center ${className}`}>
        <div className="text-gray-400 text-sm">이미지 없음</div>
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      loading={loading}
      onLoad={onLoad}
      onError={onError}
      onClick={onClick}
    />
  );
}