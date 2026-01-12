import { useEffect, useRef, useState } from 'react';
import { Loader, Plus, Minus } from 'lucide-react';

interface Store {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  address: string;
  distance?: number;
}

interface Deal {
  id: number;
  title: string;
  storeName: string;
  discountPrice: number;
  originalPrice: number;
  discountPercentage: number;
  imageUrl: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  distance?: number;
}

interface GoogleMapProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: Array<{
    lat: number;
    lng: number;
    title?: string;
    info?: string;
  }>;
  stores?: Store[];
  deals?: Deal[];
  userLocation?: { lat: number; lng: number } | null;
  onMapClick?: (lat: number, lng: number) => void;
  onMarkerClick?: (dealId: number) => void;
  onZoomChange?: (zoom: number) => void;
  onCenterChange?: (center: { lat: number; lng: number }) => void;
  showZoomControls?: boolean;
  className?: string;
  height?: string;
  moveToUserLocation?: boolean; // 사용자 위치로 이동할지 여부
}

declare global {
  interface Window {
    google: any;
    initGoogleMaps: () => void;
  }
}

export default function GoogleMap({
  center = { lat: 37.5665, lng: 126.9780 }, // 서울 기본 좌표
  zoom = 13,
  markers = [],
  stores = [],
  deals = [],
  userLocation = null,
  onMapClick,
  onMarkerClick,
  onZoomChange,
  onCenterChange,
  showZoomControls = false,
  className = "",
  height = "400px",
  moveToUserLocation = false
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [map, setMap] = useState<any>(null);
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadGoogleMaps = async () => {
      if (window.google && window.google.maps) {
        setIsLoaded(true);
        return;
      }

      if (document.getElementById('google-maps-script')) {
        return;
      }

      try {
        // Fetch API key from server
        const response = await fetch('/api/config/google-maps-key');
        if (!response.ok) {
          throw new Error('Failed to fetch Google Maps API key');
        }
        const { apiKey } = await response.json();

        if (!apiKey) {
          setError('Google Maps API 키가 설정되지 않았습니다.');
          console.error('Google Maps API key is missing from server configuration.');
          return;
        }

        const script = document.createElement('script');
        script.id = 'google-maps-script';
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&callback=initGoogleMaps`;
        script.async = true;
        script.defer = true;

        window.initGoogleMaps = () => {
          setIsLoaded(true);
        };

        script.onerror = (e) => {
          console.error('Google Maps script failed to load:', e);
          setError('Google Maps를 로드할 수 없습니다. 네트워크 연결을 확인해주세요.');
        };

        document.head.appendChild(script);
      } catch (error) {
        console.error('Error loading Google Maps:', error);
        setError('Google Maps API 키를 가져올 수 없습니다.');
      }
    };

    loadGoogleMaps();
  }, []);

  useEffect(() => {
    if (isLoaded && mapRef.current && !map) {
      try {
        const googleMap = new window.google.maps.Map(mapRef.current, {
          center: center, // center prop 사용 (초기 위치 또는 현재 위치)
          zoom: currentZoom,
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: true,
          zoomControl: !showZoomControls,
          draggable: true,
          scrollwheel: true,
          panControl: true,
          gestureHandling: 'auto',
        });

        if (onMapClick) {
          googleMap.addListener('click', (e: any) => {
            const lat = e.latLng.lat();
            const lng = e.latLng.lng();
            onMapClick(lat, lng);
          });
        }

        // 줌 변경 이벤트 리스너 추가
        googleMap.addListener('zoom_changed', () => {
          try {
            const newZoom = googleMap.getZoom();
            if (newZoom !== undefined && newZoom !== null) {
              setCurrentZoom(newZoom);
              if (onZoomChange) {
                onZoomChange(newZoom);
              }
            }
          } catch (error) {
            console.warn('줌 변경 이벤트 처리 중 오류:', error);
          }
        });

        // 지도 드래그 종료 시에만 중심점 변경 감지 (성능 최적화)
        let dragTimeout: NodeJS.Timeout;
        googleMap.addListener('dragend', () => {
          try {
            clearTimeout(dragTimeout);
            dragTimeout = setTimeout(() => {
              const newCenter = googleMap.getCenter();
              if (newCenter && onCenterChange) {
                const centerObj = {
                  lat: newCenter.lat(),
                  lng: newCenter.lng()
                };
                onCenterChange(centerObj);
              }
            }, 500); // 500ms 디바운스
          } catch (error) {
            console.warn('중심점 변경 이벤트 처리 중 오류:', error);
          }
        });

        setMap(googleMap);
      } catch (err) {
        console.error('Google Maps 초기화 오류:', err);
        setError('지도를 초기화할 수 없습니다.');
      }
    }
  }, [isLoaded, zoom, onMapClick, map]); // center 의존성 제거하여 무한루프 방지

  // center prop 변경 시 지도 중심점 업데이트
  useEffect(() => {
    if (map && center) {
      console.log('지도 중심점 업데이트:', center);
      map.setCenter(center);
    }
  }, [map, center]);

  // 사용자 위치 버튼 클릭 시에만 지도 중심점 강제 이동
  useEffect(() => {
    if (map && userLocation && moveToUserLocation) {
      map.setCenter(userLocation);
      map.setZoom(15);
    }
  }, [map, userLocation, moveToUserLocation]);

  useEffect(() => {
    if (map) {
      // 기존 마커 제거
      const existingMarkers = (map as any).customMarkers || [];
      existingMarkers.forEach((marker: any) => {
        marker.setMap(null);
      });

      const newMarkers: any[] = [];

      // 일반 마커 추가
      markers.forEach((marker) => {
        const googleMarker = new window.google.maps.Marker({
          position: { lat: marker.lat, lng: marker.lng },
          map,
          title: marker.title || '',
        });

        if (marker.info) {
          const infoWindow = new window.google.maps.InfoWindow({
            content: marker.info,
          });

          googleMarker.addListener('click', () => {
            infoWindow.open(map, googleMarker);
          });
        }

        newMarkers.push(googleMarker);
      });

      // 스토어 마커 추가
      stores.forEach((store) => {
        const googleMarker = new window.google.maps.Marker({
          position: { lat: store.latitude, lng: store.longitude },
          map,
          title: store.name,
          icon: {
            url: 'data:image/svg+xml;base64,' + btoa(`
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
                <circle cx="12" cy="12" r="10" fill="#3B82F6" stroke="white" stroke-width="2"/>
                <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">S</text>
              </svg>
            `),
            scaledSize: new window.google.maps.Size(32, 32),
          },
        });

        const infoContent = `
          <div class="p-2 max-w-xs">
            <h3 class="font-bold text-sm mb-1">${store.name}</h3>
            <p class="text-xs text-gray-600 mb-1">${store.description}</p>
            <p class="text-xs text-gray-500">${store.address}</p>
            ${store.distance ? `<p class="text-xs text-blue-600 mt-1">${store.distance.toFixed(1)}km 거리</p>` : ''}
          </div>
        `;

        const infoWindow = new window.google.maps.InfoWindow({
          content: infoContent,
        });

        googleMarker.addListener('click', () => {
          infoWindow.open(map, googleMarker);
        });

        newMarkers.push(googleMarker);
      });

      // 딜 마커 추가
      deals.forEach((deal) => {
        if (deal.latitude && deal.longitude) {
          const googleMarker = new window.google.maps.Marker({
            position: { lat: deal.latitude, lng: deal.longitude },
            map,
            title: deal.title,
            icon: {
              url: 'data:image/svg+xml;base64,' + btoa(`
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
                  <circle cx="12" cy="12" r="10" fill="#EF4444" stroke="white" stroke-width="2"/>
                  <text x="12" y="16" text-anchor="middle" fill="white" font-size="10" font-weight="bold">%</text>
                </svg>
              `),
              scaledSize: new window.google.maps.Size(32, 32),
            },
          });

          const discountPercentage = Math.round(((deal.originalPrice - deal.discountPrice) / deal.originalPrice) * 100);
          const infoContent = `
            <div class="p-2 max-w-xs cursor-pointer" onclick="window.open('/product/${deal.id}', '_self')">
              <h3 class="font-bold text-sm mb-1 text-blue-600 hover:underline">${deal.title}</h3>
              <p class="text-xs text-gray-600 mb-1">${deal.storeName}</p>
              <div class="flex items-center gap-2 mb-1">
                <span class="text-red-500 font-bold text-sm">${deal.discountPrice.toLocaleString()}원</span>
                <span class="text-gray-400 line-through text-xs">${deal.originalPrice.toLocaleString()}원</span>
                <span class="bg-red-500 text-white text-xs px-1 py-0.5 rounded">${discountPercentage}%</span>
              </div>
              ${deal.distance ? `<p class="text-xs text-blue-600">${deal.distance.toFixed(1)}km 거리</p>` : ''}
              <p class="text-xs text-gray-500 mt-1">클릭하여 상세보기</p>
            </div>
          `;

          const infoWindow = new window.google.maps.InfoWindow({
            content: infoContent,
          });

          googleMarker.addListener('click', () => {
            infoWindow.open(map, googleMarker);
            if (onMarkerClick) {
              onMarkerClick(deal.id);
            }
          });

          newMarkers.push(googleMarker);
        }
      });

      // 사용자 현재 위치 마커 추가
      if (userLocation) {
        const userMarker = new window.google.maps.Marker({
          position: { lat: userLocation.lat, lng: userLocation.lng },
          map,
          title: '내 위치',
          icon: {
            url: 'data:image/svg+xml;base64,' + btoa(`
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40">
                <circle cx="12" cy="12" r="8" fill="#4285F4" stroke="white" stroke-width="3"/>
                <circle cx="12" cy="12" r="3" fill="white"/>
              </svg>
            `),
            scaledSize: new window.google.maps.Size(40, 40),
            anchor: new window.google.maps.Point(20, 20),
          },
          zIndex: 1000, // 다른 마커들보다 위에 표시
        });

        const userInfoWindow = new window.google.maps.InfoWindow({
          content: '<div class="p-2"><strong>내 위치</strong></div>',
        });

        userMarker.addListener('click', () => {
          userInfoWindow.open(map, userMarker);
        });

        newMarkers.push(userMarker);
      }

      // 새 마커 저장
      (map as any).customMarkers = newMarkers;
    }
  }, [map, markers, stores, deals, userLocation, onMarkerClick]);

  // 줌 제어 함수들
  const zoomIn = () => {
    if (map) {
      const newZoom = Math.min(currentZoom + 1, 20);
      map.setZoom(newZoom);
      setCurrentZoom(newZoom);
    }
  };

  const zoomOut = () => {
    if (map) {
      const newZoom = Math.max(currentZoom - 1, 1);
      map.setZoom(newZoom);
      setCurrentZoom(newZoom);
    }
  };

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`} style={{ height }}>
        <div className="text-center p-4">
          <div className="text-gray-500 mb-2">🗺️</div>
          <p className="text-gray-600 text-sm mb-2">{error}</p>
          <button 
            onClick={() => {
              setError(null);
              setIsLoaded(false);
              // Remove existing script and try again
              const existingScript = document.getElementById('google-maps-script');
              if (existingScript) {
                existingScript.remove();
              }
              window.location.reload();
            }} 
            className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 rounded-lg ${className}`} style={{ height }}>
        <div className="flex flex-col items-center">
          <Loader className="w-8 h-8 animate-spin text-blue-500 mb-2" />
          <p className="text-gray-600">지도를 로드하는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ height, width: '100%', minHeight: height, maxHeight: height }}>
      <div ref={mapRef} className="w-full h-full" style={{ width: '100%', height: '100%' }} />
      
      {/* 줌 컨트롤 버튼 */}
      {showZoomControls && (
        <div className="absolute right-2 top-2 flex flex-col space-y-1 z-50 pointer-events-auto">
          <button
            onClick={zoomIn}
            className="bg-white hover:bg-gray-50 text-gray-700 rounded-full w-10 h-10 flex items-center justify-center shadow-lg border border-gray-200 transition-colors cursor-pointer"
            disabled={currentZoom >= 20}
            style={{ zIndex: 1000 }}
          >
            <Plus size={18} />
          </button>
          <button
            onClick={zoomOut}
            className="bg-white hover:bg-gray-50 text-gray-700 rounded-full w-10 h-10 flex items-center justify-center shadow-lg border border-gray-200 transition-colors cursor-pointer"
            disabled={currentZoom <= 1}
            style={{ zIndex: 1000 }}
          >
            <Minus size={18} />
          </button>
        </div>
      )}
    </div>
  );
}