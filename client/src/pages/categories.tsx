import Header from '@/components/header';
import CategoryIconGrid from '@/components/category-icon-grid';

export default function Categories() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="카테고리" showBackButton={true} />
      
      <main className="pt-32 pb-20 px-4">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900 mb-2">모든 카테고리</h1>
          <p className="text-gray-600 text-sm">원하는 카테고리를 선택하여 할인 정보를 찾아보세요</p>
        </div>
        
        <CategoryIconGrid />
      </main>
    </div>
  );
}