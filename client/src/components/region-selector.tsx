import { useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Region {
  code: string;
  name: string;
}

interface District {
  code: string;
  name: string;
  regionCode: string;
}

interface Neighborhood {
  code: string;
  name: string;
  districtCode: string;
}

// 주요 시/도 데이터
const regions: Region[] = [
  { code: '11', name: '서울특별시' },
  { code: '26', name: '부산광역시' },
  { code: '27', name: '대구광역시' },
  { code: '28', name: '인천광역시' },
  { code: '29', name: '광주광역시' },
  { code: '30', name: '대전광역시' },
  { code: '31', name: '울산광역시' },
  { code: '36', name: '세종특별자치시' },
  { code: '41', name: '경기도' },
  { code: '43', name: '충청북도' },
  { code: '44', name: '충청남도' },
  { code: '52', name: '전라북도' },
  { code: '46', name: '전라남도' },
  { code: '47', name: '경상북도' },
  { code: '48', name: '경상남도' },
  { code: '50', name: '제주특별자치도' },
  { code: '51', name: '강원도' }
];

// 주요 구/군 데이터 (서울, 경기도 위주)
const districts: District[] = [
  // 서울특별시
  { code: '110', name: '종로구', regionCode: '11' },
  { code: '140', name: '중구', regionCode: '11' },
  { code: '170', name: '용산구', regionCode: '11' },
  { code: '200', name: '성동구', regionCode: '11' },
  { code: '215', name: '광진구', regionCode: '11' },
  { code: '230', name: '동대문구', regionCode: '11' },
  { code: '260', name: '중랑구', regionCode: '11' },
  { code: '290', name: '성북구', regionCode: '11' },
  { code: '305', name: '강북구', regionCode: '11' },
  { code: '320', name: '도봉구', regionCode: '11' },
  { code: '350', name: '노원구', regionCode: '11' },
  { code: '380', name: '은평구', regionCode: '11' },
  { code: '410', name: '서대문구', regionCode: '11' },
  { code: '440', name: '마포구', regionCode: '11' },
  { code: '470', name: '양천구', regionCode: '11' },
  { code: '500', name: '강서구', regionCode: '11' },
  { code: '530', name: '구로구', regionCode: '11' },
  { code: '545', name: '금천구', regionCode: '11' },
  { code: '560', name: '영등포구', regionCode: '11' },
  { code: '590', name: '동작구', regionCode: '11' },
  { code: '620', name: '관악구', regionCode: '11' },
  { code: '650', name: '서초구', regionCode: '11' },
  { code: '680', name: '강남구', regionCode: '11' },
  { code: '710', name: '송파구', regionCode: '11' },
  { code: '740', name: '강동구', regionCode: '11' },
  
  // 경기도
  { code: '131', name: '수원시', regionCode: '41' },
  { code: '133', name: '성남시', regionCode: '41' },
  { code: '135', name: '의정부시', regionCode: '41' },
  { code: '136', name: '안양시', regionCode: '41' },
  { code: '137', name: '부천시', regionCode: '41' },
  { code: '138', name: '광명시', regionCode: '41' },
  { code: '139', name: '평택시', regionCode: '41' },
  { code: '141', name: '동두천시', regionCode: '41' },
  { code: '143', name: '안산시', regionCode: '41' },
  { code: '144', name: '고양시', regionCode: '41' },
  { code: '145', name: '과천시', regionCode: '41' },
  { code: '146', name: '구리시', regionCode: '41' },
  { code: '147', name: '남양주시', regionCode: '41' },
  { code: '148', name: '오산시', regionCode: '41' },
  { code: '149', name: '시흥시', regionCode: '41' },
  { code: '150', name: '군포시', regionCode: '41' },
  { code: '151', name: '의왕시', regionCode: '41' },
  { code: '152', name: '하남시', regionCode: '41' },
  { code: '153', name: '용인시', regionCode: '41' },
  { code: '154', name: '파주시', regionCode: '41' },
  { code: '155', name: '이천시', regionCode: '41' },
  { code: '156', name: '안성시', regionCode: '41' },
  { code: '157', name: '김포시', regionCode: '41' },
  { code: '158', name: '화성시', regionCode: '41' },
  { code: '159', name: '광주시', regionCode: '41' }
];

// 전국 주요 동/면 데이터
const neighborhoods: Neighborhood[] = [
  // 강남구
  { code: '10100', name: '신사동', districtCode: '680' },
  { code: '10200', name: '논현동', districtCode: '680' },
  { code: '10300', name: '압구정동', districtCode: '680' },
  { code: '10400', name: '청담동', districtCode: '680' },
  { code: '10500', name: '삼성동', districtCode: '680' },
  { code: '10600', name: '대치동', districtCode: '680' },
  { code: '10700', name: '역삼동', districtCode: '680' },
  { code: '10800', name: '도곡동', districtCode: '680' },
  { code: '10900', name: '개포동', districtCode: '680' },
  { code: '11000', name: '일원동', districtCode: '680' },
  { code: '11100', name: '수서동', districtCode: '680' },
  
  // 서초구
  { code: '20100', name: '서초동', districtCode: '650' },
  { code: '20200', name: '잠원동', districtCode: '650' },
  { code: '20300', name: '반포동', districtCode: '650' },
  { code: '20400', name: '방배동', districtCode: '650' },
  { code: '20500', name: '양재동', districtCode: '650' },
  { code: '20600', name: '내곡동', districtCode: '650' },
  
  // 송파구
  { code: '30100', name: '풍납동', districtCode: '710' },
  { code: '30200', name: '거여동', districtCode: '710' },
  { code: '30300', name: '마천동', districtCode: '710' },
  { code: '30400', name: '방이동', districtCode: '710' },
  { code: '30500', name: '오금동', districtCode: '710' },
  { code: '30600', name: '송파동', districtCode: '710' },
  { code: '30700', name: '석촌동', districtCode: '710' },
  { code: '30800', name: '삼전동', districtCode: '710' },
  { code: '30900', name: '가락동', districtCode: '710' },
  { code: '31000', name: '문정동', districtCode: '710' },
  { code: '31100', name: '장지동', districtCode: '710' },
  { code: '31200', name: '잠실동', districtCode: '710' },
  
  // 종로구
  { code: '40100', name: '청운효자동', districtCode: '110' },
  { code: '40200', name: '사직동', districtCode: '110' },
  { code: '40300', name: '삼청동', districtCode: '110' },
  { code: '40400', name: '부암동', districtCode: '110' },
  { code: '40500', name: '평창동', districtCode: '110' },
  { code: '40600', name: '무악동', districtCode: '110' },
  { code: '40700', name: '교남동', districtCode: '110' },
  { code: '40800', name: '가회동', districtCode: '110' },
  { code: '40900', name: '종로1가동', districtCode: '110' },
  { code: '41000', name: '종로2가동', districtCode: '110' },
  
  // 중구
  { code: '50100', name: '소공동', districtCode: '140' },
  { code: '50200', name: '회현동', districtCode: '140' },
  { code: '50300', name: '명동', districtCode: '140' },
  { code: '50400', name: '필동', districtCode: '140' },
  { code: '50500', name: '장충동', districtCode: '140' },
  { code: '50600', name: '광희동', districtCode: '140' },
  { code: '50700', name: '을지로동', districtCode: '140' },
  { code: '50800', name: '신당동', districtCode: '140' },
  { code: '50900', name: '다산동', districtCode: '140' },
  { code: '51000', name: '약수동', districtCode: '140' },
  
  // 마포구
  { code: '60100', name: '공덕동', districtCode: '440' },
  { code: '60200', name: '아현동', districtCode: '440' },
  { code: '60300', name: '용강동', districtCode: '440' },
  { code: '60400', name: '대흥동', districtCode: '440' },
  { code: '60500', name: '신수동', districtCode: '440' },
  { code: '60600', name: '서강동', districtCode: '440' },
  { code: '60700', name: '서교동', districtCode: '440' },
  { code: '60800', name: '합정동', districtCode: '440' },
  { code: '60900', name: '망원동', districtCode: '440' },
  { code: '61000', name: '연남동', districtCode: '440' },
  { code: '61100', name: '성산동', districtCode: '440' },
  { code: '61200', name: '상암동', districtCode: '440' },
  
  // 수원시
  { code: '70100', name: '장안구', districtCode: '131' },
  { code: '70200', name: '권선구', districtCode: '131' },
  { code: '70300', name: '팔달구', districtCode: '131' },
  { code: '70400', name: '영통구', districtCode: '131' },
  
  // 성남시
  { code: '80100', name: '수정구', districtCode: '133' },
  { code: '80200', name: '중원구', districtCode: '133' },
  { code: '80300', name: '분당구', districtCode: '133' },
  
  // 고양시
  { code: '90100', name: '덕양구', districtCode: '144' },
  { code: '90200', name: '일산동구', districtCode: '144' },
  { code: '90300', name: '일산서구', districtCode: '144' },
  
  // 용인시
  { code: '100100', name: '처인구', districtCode: '153' },
  { code: '100200', name: '기흥구', districtCode: '153' },
  { code: '100300', name: '수지구', districtCode: '153' },
  
  // 부천시
  { code: '110100', name: '원미구', districtCode: '137' },
  { code: '110200', name: '소사구', districtCode: '137' },
  { code: '110300', name: '오정구', districtCode: '137' },
  
  // 안양시
  { code: '120100', name: '만안구', districtCode: '136' },
  { code: '120200', name: '동안구', districtCode: '136' },
  
  // 안산시
  { code: '130100', name: '상록구', districtCode: '143' },
  { code: '130200', name: '단원구', districtCode: '143' }
];

interface RegionSelectorProps {
  onRegionChange?: (region: string | null, district: string | null, neighborhood: string | null) => void;
}

export default function RegionSelector({ onRegionChange }: RegionSelectorProps) {
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>('');

  const availableDistricts = districts.filter(d => d.regionCode === selectedRegion);
  const availableNeighborhoods = neighborhoods.filter(n => n.districtCode === selectedDistrict);

  const handleRegionChange = (value: string) => {
    setSelectedRegion(value);
    setSelectedDistrict('');
    setSelectedNeighborhood('');
    
    const region = regions.find(r => r.code === value);
    onRegionChange?.(region?.name || null, null, null);
  };

  const handleDistrictChange = (value: string) => {
    setSelectedDistrict(value);
    setSelectedNeighborhood('');
    
    const region = regions.find(r => r.code === selectedRegion);
    const district = districts.find(d => d.code === value);
    onRegionChange?.(region?.name || null, district?.name || null, null);
  };

  const handleNeighborhoodChange = (value: string) => {
    setSelectedNeighborhood(value);
    
    const region = regions.find(r => r.code === selectedRegion);
    const district = districts.find(d => d.code === selectedDistrict);
    const neighborhood = neighborhoods.find(n => n.code === value);
    onRegionChange?.(region?.name || null, district?.name || null, neighborhood?.name || null);
  };

  const clearSelection = () => {
    setSelectedRegion('');
    setSelectedDistrict('');
    setSelectedNeighborhood('');
    onRegionChange?.(null, null, null);
  };

  return (
    <div className="flex space-x-2">
      {/* 시/도 선택 */}
      <Select value={selectedRegion} onValueChange={handleRegionChange}>
        <SelectTrigger className="h-7 border-gray-200 rounded text-xs bg-white focus:outline-none px-3">
          <SelectValue placeholder="지역/시/도를 선택하세요" />
        </SelectTrigger>
        <SelectContent className="rounded border-gray-200">
          {regions.map((region) => (
            <SelectItem key={region.code} value={region.code} className="text-xs">
              {region.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* 구/군 선택 */}
      {selectedRegion && (
        <Select 
          value={selectedDistrict} 
          onValueChange={handleDistrictChange}
        >
          <SelectTrigger className="h-7 border-gray-200 rounded text-xs bg-white focus:outline-none px-3">
            <SelectValue placeholder="구/군을 선택하세요" />
          </SelectTrigger>
          <SelectContent className="rounded border-gray-200">
            {availableDistricts.map((district) => (
              <SelectItem key={district.code} value={district.code} className="text-xs">
                {district.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* 동/읍/면 선택 */}
      {selectedDistrict && availableNeighborhoods.length > 0 && (
        <Select 
          value={selectedNeighborhood} 
          onValueChange={handleNeighborhoodChange}
        >
          <SelectTrigger className="h-7 border-gray-200 rounded text-xs bg-white focus:outline-none px-3">
            <SelectValue placeholder="동/읍/면을 선택하세요" />
          </SelectTrigger>
          <SelectContent className="rounded border-gray-200">
            {availableNeighborhoods.map((neighborhood) => (
              <SelectItem key={neighborhood.code} value={neighborhood.code} className="text-xs">
                {neighborhood.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* 초기화 버튼 */}
      {(selectedRegion || selectedDistrict || selectedNeighborhood) && (
        <button
          onClick={clearSelection}
          className="px-3 py-1 h-7 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
        >
          전체
        </button>
      )}
    </div>
  );
}