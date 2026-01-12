// Script to create sample products for each category
const categories = ['식품', '의류', '전자제품', '생활용품', '스포츠'];

const sampleProducts = {
  '식품': [
    {
      title: '프리미엄 한우 세트 특가',
      storeName: '한우마을',
      description: '국내산 1등급 한우로 만든 프리미엄 세트입니다. 구이용, 불고기용, 국거리용 다양하게 포함되어 있습니다.',
      originalPrice: 150000,
      discountPrice: 99000,
      category: '식품',
      imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500'
    },
    {
      title: '유기농 딸기 1kg 할인',
      storeName: '딸기농장',
      description: '논산에서 직송하는 유기농 딸기입니다. 당도가 높고 향이 진한 프리미엄 딸기를 특가로 만나보세요.',
      originalPrice: 25000,
      discountPrice: 18000,
      category: '식품',
      imageUrl: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=500'
    },
    {
      title: '수제 김치 3kg 세트',
      storeName: '할머니 김치',
      description: '100% 국산 재료로 만든 전통 방식의 수제 김치입니다. 배추김치, 깍두기, 총각김치 세트로 구성되어 있습니다.',
      originalPrice: 35000,
      discountPrice: 25000,
      category: '식품',
      imageUrl: 'https://images.unsplash.com/photo-1635321593217-40050ad13c74?w=500'
    },
    {
      title: '제주 흑돼지 바베큐 세트',
      storeName: '제주 맛집',
      description: '제주도에서 직송하는 흑돼지 바베큐 세트입니다. 삼겹살, 목살, 갈비 등 다양한 부위가 포함되어 있습니다.',
      originalPrice: 80000,
      discountPrice: 59000,
      category: '식품',
      imageUrl: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=500'
    },
    {
      title: '프리미엄 쌀 20kg 특가',
      storeName: '농부의 쌀',
      description: '충청도 친환경 농법으로 재배한 프리미엄 쌀입니다. 윤기와 찰기가 뛰어난 최상급 품질입니다.',
      originalPrice: 55000,
      discountPrice: 42000,
      category: '식품',
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500'
    }
  ],
  '의류': [
    {
      title: '겨울 패딩 점퍼 50% 할인',
      storeName: '패션플러스',
      description: '고급 오리털로 제작된 겨울 패딩 점퍼입니다. 방풍, 방수 기능이 뛰어나며 스타일리시한 디자인입니다.',
      originalPrice: 200000,
      discountPrice: 100000,
      category: '의류',
      imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500'
    },
    {
      title: '명품 가죽 지갑 특가',
      storeName: '레더샵',
      description: '이탈리아산 천연 가죽으로 제작된 고급 지갑입니다. 수공예로 제작되어 내구성이 뛰어납니다.',
      originalPrice: 120000,
      discountPrice: 75000,
      category: '의류',
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500'
    },
    {
      title: '캐시미어 스웨터 할인',
      storeName: '니트컬렉션',
      description: '100% 캐시미어로 제작된 고급 스웨터입니다. 부드러운 촉감과 우아한 실루엣이 매력적입니다.',
      originalPrice: 180000,
      discountPrice: 120000,
      category: '의류',
      imageUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=500'
    },
    {
      title: '운동화 브랜드 세일',
      storeName: '스포츠샵',
      description: '인기 브랜드 운동화를 특가로 판매합니다. 다양한 사이즈와 컬러 옵션이 준비되어 있습니다.',
      originalPrice: 150000,
      discountPrice: 89000,
      category: '의류',
      imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'
    },
    {
      title: '정장 슈트 맞춤 제작',
      storeName: '신사복점',
      description: '고급 원단으로 제작하는 맞춤 정장입니다. 전문 재단사가 개인 맞춤으로 제작해드립니다.',
      originalPrice: 500000,
      discountPrice: 350000,
      category: '의류',
      imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500'
    }
  ],
  '전자제품': [
    {
      title: '스마트폰 최신 모델 할인',
      storeName: '전자랜드',
      description: '최신 출시된 스마트폰을 특가로 판매합니다. 고성능 카메라와 배터리 성능이 뛰어납니다.',
      originalPrice: 1200000,
      discountPrice: 950000,
      category: '전자제품',
      imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500'
    },
    {
      title: '무선 이어폰 프리미엄',
      storeName: '오디오샵',
      description: '노이즈 캔슬링 기능이 탑재된 프리미엄 무선 이어폰입니다. 고음질 사운드를 경험하세요.',
      originalPrice: 300000,
      discountPrice: 199000,
      category: '전자제품',
      imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500'
    },
    {
      title: '게이밍 노트북 특가',
      storeName: '컴퓨터마트',
      description: '고성능 그래픽카드와 프로세서를 탑재한 게이밍 노트북입니다. 최신 게임을 원활하게 플레이할 수 있습니다.',
      originalPrice: 2500000,
      discountPrice: 1890000,
      category: '전자제품',
      imageUrl: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=500'
    },
    {
      title: '4K 스마트 TV 할인',
      storeName: 'TV월드',
      description: '55인치 4K UHD 스마트 TV를 특가로 판매합니다. 선명한 화질과 다양한 스마트 기능을 제공합니다.',
      originalPrice: 800000,
      discountPrice: 599000,
      category: '전자제품',
      imageUrl: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=500'
    },
    {
      title: '공기청정기 프리미엄',
      storeName: '가전센터',
      description: 'HEPA 필터가 탑재된 고성능 공기청정기입니다. 미세먼지와 바이러스를 효과적으로 제거합니다.',
      originalPrice: 450000,
      discountPrice: 299000,
      category: '전자제품',
      imageUrl: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=500'
    }
  ],
  '생활용품': [
    {
      title: '친환경 세제 세트',
      storeName: '생활마트',
      description: '화학성분을 배제한 친환경 세제 세트입니다. 세탁세제, 주방세제, 바닥세제가 포함되어 있습니다.',
      originalPrice: 45000,
      discountPrice: 29000,
      category: '생활용품',
      imageUrl: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=500'
    },
    {
      title: '수납 정리함 10개 세트',
      storeName: '정리수납',
      description: '투명한 플라스틱 소재의 수납함 세트입니다. 다양한 크기로 구성되어 효율적인 정리가 가능합니다.',
      originalPrice: 60000,
      discountPrice: 39000,
      category: '생활용품',
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500'
    },
    {
      title: '프리미엄 타월 세트',
      storeName: '홈텍스타일',
      description: '고급 면 100%로 제작된 프리미엄 타월 세트입니다. 부드럽고 흡수력이 뛰어납니다.',
      originalPrice: 80000,
      discountPrice: 55000,
      category: '생활용품',
      imageUrl: 'https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=500'
    },
    {
      title: '방향제 디퓨저 세트',
      storeName: '향기로운집',
      description: '천연 에센셜 오일을 사용한 디퓨저 세트입니다. 다양한 향으로 구성되어 있어 취향에 맞게 선택 가능합니다.',
      originalPrice: 35000,
      discountPrice: 24000,
      category: '생활용품',
      imageUrl: 'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=500'
    },
    {
      title: '주방용품 올인원 세트',
      storeName: '키친마스터',
      description: '요리에 필요한 모든 도구가 포함된 주방용품 세트입니다. 칼, 도마, 조리도구 등이 모두 들어있습니다.',
      originalPrice: 120000,
      discountPrice: 79000,
      category: '생활용품',
      imageUrl: 'https://images.unsplash.com/photo-1556909114-4f5ac64434c3?w=500'
    }
  ],
  '스포츠': [
    {
      title: '홈트레이닝 덤벨 세트',
      storeName: '피트니스샵',
      description: '집에서 운동할 수 있는 조절식 덤벨 세트입니다. 1kg부터 20kg까지 조절 가능하여 다양한 운동이 가능합니다.',
      originalPrice: 200000,
      discountPrice: 139000,
      category: '스포츠',
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500'
    },
    {
      title: '요가매트 프리미엄',
      storeName: '요가스튜디오',
      description: '고급 TPE 소재로 제작된 프리미엄 요가매트입니다. 미끄럼 방지 기능과 쿠션감이 뛰어납니다.',
      originalPrice: 80000,
      discountPrice: 49000,
      category: '스포츠',
      imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=500'
    },
    {
      title: '축구화 프로 모델',
      storeName: '스포츠용품점',
      description: '프로 선수들이 사용하는 고급 축구화입니다. 뛰어난 그립감과 볼터치 감각을 제공합니다.',
      originalPrice: 250000,
      discountPrice: 179000,
      category: '스포츠',
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500'
    },
    {
      title: '골프클럽 세트 할인',
      storeName: '골프샵',
      description: '초급자부터 중급자까지 사용할 수 있는 골프클럽 풀세트입니다. 드라이버, 아이언, 퍼터가 모두 포함되어 있습니다.',
      originalPrice: 800000,
      discountPrice: 599000,
      category: '스포츠',
      imageUrl: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=500'
    },
    {
      title: '러닝머신 가정용',
      storeName: '홈피트니스',
      description: '가정에서 사용할 수 있는 소형 러닝머신입니다. 접이식 구조로 공간 활용도가 높습니다.',
      originalPrice: 1500000,
      discountPrice: 999000,
      category: '스포츠',
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500'
    }
  ]
};

async function createSampleProducts() {
  console.log('Creating sample products for each category...');
  
  for (const [category, products] of Object.entries(sampleProducts)) {
    console.log(`\nCreating products for category: ${category}`);
    
    for (const product of products) {
      try {
        const response = await fetch('http://localhost:5000/api/discounts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(product)
        });
        
        if (response.ok) {
          const result = await response.json();
          console.log(`✓ Created: ${product.title} (ID: ${result.id})`);
        } else {
          const error = await response.text();
          console.log(`✗ Failed to create: ${product.title} - ${error}`);
        }
      } catch (error) {
        console.log(`✗ Error creating ${product.title}:`, error.message);
      }
      
      // Wait 500ms between requests to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  console.log('\nSample product creation completed!');
}

// Run the script
createSampleProducts().catch(console.error);