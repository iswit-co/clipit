import { useRef, useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface MapMarker {
  position: {
    lat: number;
    lng: number;
  };
  title: string;
  icon?: string;
}

interface MapViewProps {
  center: {
    lat: number;
    lng: number;
  };
  markers?: MapMarker[];
  zoom?: number;
  onClick?: (location: { lat: number; lng: number }, marker?: MapMarker) => void;
}

export function MapView({ center, markers = [], zoom = 14, onClick }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [mapMarkers, setMapMarkers] = useState<google.maps.Marker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Initialize map
  useEffect(() => {
    if (!mapRef.current || !window.google || !window.google.maps) {
      return;
    }
    
    const mapInstance = new google.maps.Map(mapRef.current, {
      center,
      zoom,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: false,
      styles: [
        {
          featureType: "poi",
          elementType: "labels",
          stylers: [
            { visibility: "off" }
          ]
        }
      ]
    });
    
    setMap(mapInstance);
    setIsLoading(false);
    
    if (onClick) {
      mapInstance.addListener('click', (e: google.maps.MapMouseEvent) => {
        if (e.latLng) {
          const clickedLat = e.latLng.lat();
          const clickedLng = e.latLng.lng();
          onClick({ lat: clickedLat, lng: clickedLng });
        }
      });
    }
    
    return () => {
      // Clean up
      mapMarkers.forEach(marker => marker.setMap(null));
    };
  }, [mapRef]);
  
  // Update center when it changes
  useEffect(() => {
    if (map) {
      map.setCenter(center);
    }
  }, [center, map]);
  
  // Update zoom when it changes
  useEffect(() => {
    if (map) {
      map.setZoom(zoom);
    }
  }, [zoom, map]);
  
  // Update markers when they change
  useEffect(() => {
    if (!map) return;
    
    // Clear previous markers
    mapMarkers.forEach(marker => marker.setMap(null));
    
    // Add new markers
    const newMapMarkers = markers.map(marker => {
      let icon;
      
      switch(marker.icon) {
        case 'store':
          icon = {
            url: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
            scaledSize: new google.maps.Size(32, 32)
          };
          break;
        case 'selected-store':
          icon = {
            url: "https://maps.google.com/mapfiles/ms/icons/pink-dot.png",
            scaledSize: new google.maps.Size(38, 38)
          };
          break;
        case 'discount':
          icon = {
            url: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
            scaledSize: new google.maps.Size(32, 32)
          };
          break;
        case 'user':
          icon = {
            url: "https://maps.google.com/mapfiles/ms/icons/green-dot.png",
            scaledSize: new google.maps.Size(32, 32)
          };
          break;
        default:
          icon = null;
      }
      
      const newMarker = new google.maps.Marker({
        position: marker.position,
        map,
        title: marker.title,
        icon,
        animation: google.maps.Animation.DROP
      });
      
      if (onClick) {
        newMarker.addListener('click', () => {
          onClick(marker.position, marker);
        });
      }
      
      return newMarker;
    });
    
    setMapMarkers(newMapMarkers);
    
    return () => {
      newMapMarkers.forEach(marker => marker.setMap(null));
    };
  }, [markers, map, onClick]);
  
  return (
    <>
      {isLoading && <Skeleton className="h-full w-full" />}
      <div 
        ref={mapRef} 
        className="h-full w-full"
        style={{ opacity: isLoading ? 0 : 1 }}
      />
    </>
  );
}
