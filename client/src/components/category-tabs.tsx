import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface CategoryTabsProps {
  onCategoryChange?: (category: string) => void;
}

export default function CategoryTabs({ onCategoryChange }: CategoryTabsProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', name: '전체' },
    { id: 'electronics-furniture', name: '가전/가구' },
    { id: 'fashion-beauty', name: '패션/미용' },
    { id: 'food-health', name: '식료/건강' },
    { id: 'computer-games', name: '컴퓨터/게임' },
    { id: 'travel-sports', name: '여행/스포츠' },
    { id: 'kids', name: '유아동/키즈' },
    { id: 'finance', name: '금융' },
    { id: 'education', name: '교육' },
    { id: 'pets-other', name: '반려동물/기타' },
    { id: 'international', name: '해외직구' },
  ];

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    onCategoryChange?.(categoryId);
  };

  return (
    <div className="px-3 sm:px-4 mb-3 sm:mb-4">
      <Tabs value={selectedCategory} onValueChange={handleCategoryChange}>
        <div className="overflow-x-auto scrollbar-hide">
          <TabsList className="flex w-max min-w-full h-auto gap-1 p-1 bg-gray-100/50">
            {categories.map((category) => (
              <TabsTrigger 
                key={category.id} 
                value={category.id}
                className="text-xs sm:text-sm px-2 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap flex-shrink-0 rounded-lg font-medium transition-all duration-150 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-primary"
              >
                {category.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
    </div>
  );
}