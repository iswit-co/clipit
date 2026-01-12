import { useQuery } from '@tanstack/react-query';
import { FeaturedDiscount } from '@/components/discount-carousel';
import { HotDeal } from '@/components/hot-deals-section';
import { UserDeal } from '@/components/user-shared-deals-section';

export function useDiscounts() {
  const { 
    data: featuredDiscounts,
    isLoading: isFeaturedLoading,
    isError: isFeaturedError,
  } = useQuery<FeaturedDiscount[]>({
    queryKey: ['/api/discounts/featured'],
  });
  
  const { 
    data: hotDeals,
    isLoading: isHotDealsLoading,
    isError: isHotDealsError,
  } = useQuery<HotDeal[]>({
    queryKey: ['/api/discounts/hot'],
  });

  const { 
    data: premiumDeals,
    isLoading: isPremiumDealsLoading,
    isError: isPremiumDealsError,
  } = useQuery<HotDeal[]>({
    queryKey: ['/api/discounts/premium'],
  });
  
  const { 
    data: userDeals,
    isLoading: isUserDealsLoading,
    isError: isUserDealsError,
  } = useQuery<UserDeal[]>({
    queryKey: ['/api/discounts/community'],
  });
  
  const isLoading = isFeaturedLoading || isHotDealsLoading || isPremiumDealsLoading || isUserDealsLoading;
  const isError = isFeaturedError || isHotDealsError || isPremiumDealsError || isUserDealsError;
  
  return {
    featuredDiscounts,
    hotDeals,
    premiumDeals,
    userDeals,
    isLoading,
    isError,
  };
}
