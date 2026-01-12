import { Link } from 'wouter';
import { 
  Tv, 
  Shirt, 
  Apple, 
  Monitor, 
  Plane, 
  Baby, 
  CreditCard, 
  GraduationCap, 
  Dog, 
  Globe 
} from 'lucide-react';

interface CategoryItem {
  name: string;
  icon: React.ReactNode;
  bgColor: string;
  iconColor: string;
  path: string;
  isNew?: boolean;
}

export default function CategoryIconGrid() {
  const categories: CategoryItem[] = [
    {
      name: '가전/가구',
      icon: <Tv className="text-blue-500 text-xl" />,
      bgColor: 'bg-blue-100',
      iconColor: 'text-blue-500',
      path: '/category/electronics-furniture',
    },
    {
      name: '패션/미용',
      icon: <Shirt className="text-pink-500 text-xl" />,
      bgColor: 'bg-pink-100',
      iconColor: 'text-pink-500',
      path: '/category/fashion-beauty',
    },
    {
      name: '식료/건강',
      icon: <Apple className="text-green-500 text-xl" />,
      bgColor: 'bg-green-100',
      iconColor: 'text-green-500',
      path: '/category/food-health',
    },
    {
      name: '컴퓨터/게임',
      icon: <Monitor className="text-purple-500 text-xl" />,
      bgColor: 'bg-purple-100',
      iconColor: 'text-purple-500',
      path: '/category/computer-games',
    },
    {
      name: '여행/스포츠',
      icon: <Plane className="text-orange-500 text-xl" />,
      bgColor: 'bg-orange-100',
      iconColor: 'text-orange-500',
      path: '/category/travel-sports',
    },
    {
      name: '유아동/키즈',
      icon: <Baby className="text-yellow-500 text-xl" />,
      bgColor: 'bg-yellow-100',
      iconColor: 'text-yellow-500',
      path: '/category/kids',
    },
    {
      name: '금융',
      icon: <CreditCard className="text-indigo-500 text-xl" />,
      bgColor: 'bg-indigo-100',
      iconColor: 'text-indigo-500',
      path: '/category/finance',
    },
    {
      name: '교육',
      icon: <GraduationCap className="text-teal-500 text-xl" />,
      bgColor: 'bg-teal-100',
      iconColor: 'text-teal-500',
      path: '/category/education',
    },
    {
      name: '반려동물/기타',
      icon: <Dog className="text-amber-500 text-xl" />,
      bgColor: 'bg-amber-100',
      iconColor: 'text-amber-500',
      path: '/category/pets-other',
    },
    {
      name: '해외직구',
      icon: <Globe className="text-cyan-500 text-xl" />,
      bgColor: 'bg-cyan-100',
      iconColor: 'text-cyan-500',
      path: '/category/international',
    },
  ];

  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-3 mb-3 sm:mb-4 px-3 sm:px-4">
      {categories.map((category) => (
        <Link key={category.name} href={category.path} className="flex flex-col items-center relative group">
          <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-lg ${category.bgColor} flex items-center justify-center mb-1.5 sm:mb-2 group-active:scale-95 transition-transform duration-150 shadow-sm`}>
            <div className={`${category.iconColor} w-6 h-6 sm:w-7 sm:h-7`}>
              {category.icon}
            </div>
          </div>
          <span className="text-[10px] sm:text-xs text-center leading-tight text-gray-700 font-medium max-w-full truncate px-1">
            {category.name}
          </span>
          {category.isNew && (
            <span className="absolute -top-1 -right-1 bg-primary text-white text-[8px] sm:text-[10px] px-1 rounded-full font-bold shadow-sm">
              New
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}