import React, { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  children: React.ReactNode;
}

export default function GoogleMapsWrapper({ children }: Props) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadGoogleMaps = async () => {
      // Check if Google Maps is already loaded
      if (window.google && window.google.maps) {
        setIsLoaded(true);
        return;
      }

      // Check if script is already being loaded
      if (document.querySelector('script[src*="maps.googleapis.com"]')) {
        // Script is loading, wait for it
        const checkLoaded = () => {
          if (window.google && window.google.maps) {
            setIsLoaded(true);
          } else {
            setTimeout(checkLoaded, 500);
          }
        };
        checkLoaded();
        return;
      }

      // Fetch API key from server
      let apiKey;
      try {
        const response = await fetch('/api/config/google-maps-key');
        if (!response.ok) {
          throw new Error('Failed to fetch Google Maps API key');
        }
        const data = await response.json();
        apiKey = data.apiKey;
      } catch (error) {
        console.error('Error fetching Google Maps API key:', error);
        setError('Google Maps API 키를 가져올 수 없습니다.');
        return;
      }

      if (!apiKey) {
        setError('Google Maps API 키가 설정되지 않았습니다.');
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        if (window.google && window.google.maps) {
          setIsLoaded(true);
        } else {
          setError('Google Maps 로드 중 오류가 발생했습니다.');
        }
      };

      script.onerror = () => {
        setError('Google Maps 스크립트를 불러올 수 없습니다. 인터넷 연결을 확인해주세요.');
      };

      document.head.appendChild(script);
    };

    // Add a timeout to prevent infinite waiting
    const timeout = setTimeout(() => {
      if (!isLoaded) {
        setError('Google Maps 로드 시간이 초과되었습니다. 페이지를 새로고침해주세요.');
      }
    }, 15000);

    loadGoogleMaps();

    return () => {
      clearTimeout(timeout);
    };
  }, []);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-100 p-4 rounded-lg">
        <p className="text-red-500 text-center mb-2">{error}</p>
        <p className="text-sm text-gray-500 text-center">
          지도를 불러오는 데 문제가 발생했습니다. 인터넷 연결을 확인해주세요.
        </p>
      </div>
    );
  }

  if (!isLoaded) {
    return <Skeleton className="h-full w-full" />;
  }

  return <>{children}</>;
}