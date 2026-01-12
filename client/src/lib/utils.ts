import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return `₩${price.toLocaleString('ko-KR')}`;
}

export function calculateDiscountedPrice(originalPrice: number, discountPercentage: number): number {
  return Math.round(originalPrice * (100 - discountPercentage) / 100);
}

export function formatDistanceToKm(distanceInMeters: number): string {
  return `${(distanceInMeters / 1000).toFixed(1)}km`;
}

export function formatTimeAgo(date: Date | string): string {
  try {
    // 날짜 유효성 검사 및 변환
    const targetDate = date instanceof Date ? date : new Date(date);
    
    // 유효하지 않은 날짜인 경우 기본값 반환
    if (isNaN(targetDate.getTime())) {
      return '날짜 정보 없음';
    }
    
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - targetDate.getTime()) / 1000);
    
    // 음수인 경우 (미래 날짜) 처리
    if (diffInSeconds < 0) {
      return '방금 전';
    }
    
    if (diffInSeconds < 60) return '방금 전';
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}분 전`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}시간 전`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '어제';
    if (diffInDays < 7) return `${diffInDays}일 전`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return `${diffInWeeks}주 전`;
    
    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths < 12) return `${diffInMonths}개월 전`;
    
    return `${Math.floor(diffInMonths / 12)}년 전`;
  } catch (error) {
    // 에러 발생 시 기본값 반환
    return '날짜 정보 없음';
  }
}

export function maskUsername(username: string): string {
  if (!username) return username;
  
  // 공백으로 단어 분리
  const words = username.split(' ');
  
  if (words.length <= 2) {
    // 2단어 이하면 기존 방식 사용 (앞 4글자 표시)
    if (username.length <= 4) return username;
    const firstFourChars = username.substring(0, 4);
    const remainingLength = username.length - 4;
    const maskedPart = 'X'.repeat(remainingLength);
    return firstFourChars + maskedPart;
  }
  
  // 3단어 이상이면 앞 2단어 표시, 뒤 단어들 마스킹
  const visibleWords = words.slice(0, 2);
  const hiddenWords = words.slice(2);
  const maskedWords = hiddenWords.map(word => 'X'.repeat(word.length));
  
  return [...visibleWords, ...maskedWords].join(' ');
}
