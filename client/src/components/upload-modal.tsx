import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Camera, X, MapPin, Upload, Calendar, Image as ImageIcon } from 'lucide-react';
import CategoryNotice from '@/components/category-notice';
import { useAuth } from '@/hooks/useAuth';

const uploadSchema = z.object({
  title: z.string().min(2, {
    message: "제목은 2글자 이상 입력해주세요.",
  }).max(15, {
    message: "제목은 15글자 이하로 입력해주세요.",
  }),
  storeName: z.string().min(2, {
    message: "상점명은 2글자 이상 입력해주세요.",
  }),
  description: z.string().min(10, {
    message: "설명은 10글자 이상 입력해주세요.",
  }),
  originalPrice: z.string(),
  discountPrice: z.string(),
  category: z.string(),
  websiteUrl: z.string().optional(),
  address: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  saleStartDate: z.string().optional(),
  saleEndDate: z.string().optional(),
});

type UploadFormValues = z.infer<typeof uploadSchema>;

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UploadModal({ isOpen, onClose }: UploadModalProps) {
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [additionalImages, setAdditionalImages] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [selectedAdditionalImageIndex, setSelectedAdditionalImageIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const additionalFileInputRef = useRef<HTMLInputElement>(null);
  
  // Check if user is premium
  const isPremiumUser = user?.membershipType === 'PREMIUM';
  
  const categories = [
    "가전/가구",
    "패션/미용", 
    "식료/건강",
    "컴퓨터/게임",
    "여행/스포츠",
    "유아동/키즈",
    "금융",
    "교육",
    "반려동물/기타",
    "해외직구"
  ];

  // 지역/시/도 데이터
  const regions = {
    "서울특별시": ["강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구", "노원구", "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구", "성동구", "성북구", "송파구", "양천구", "영등포구", "용산구", "은평구", "종로구", "중구", "중랑구"],
    "부산광역시": ["강서구", "금정구", "남구", "동구", "동래구", "부산진구", "북구", "사상구", "사하구", "서구", "수영구", "연제구", "영도구", "중구", "해운대구", "기장군"],
    "대구광역시": ["남구", "달서구", "동구", "북구", "서구", "수성구", "중구", "달성군"],
    "인천광역시": ["계양구", "남동구", "동구", "미추홀구", "부평구", "서구", "연수구", "중구", "강화군", "옹진군"],
    "광주광역시": ["광산구", "남구", "동구", "북구", "서구"],
    "대전광역시": ["대덕구", "동구", "서구", "유성구", "중구"],
    "울산광역시": ["남구", "동구", "북구", "중구", "울주군"],
    "세종특별자치시": ["세종시"],
    "경기도": ["고양시", "과천시", "광명시", "광주시", "구리시", "군포시", "김포시", "남양주시", "동두천시", "부천시", "성남시", "수원시", "시흥시", "안산시", "안성시", "안양시", "양주시", "오산시", "용인시", "의왕시", "의정부시", "이천시", "파주시", "평택시", "포천시", "하남시", "화성시", "가평군", "양평군", "여주시", "연천군"],
    "강원도": ["강릉시", "동해시", "삼척시", "속초시", "원주시", "춘천시", "태백시", "고성군", "양구군", "양양군", "영월군", "인제군", "정선군", "철원군", "평창군", "홍천군", "화천군", "횡성군"],
    "충청북도": ["제천시", "청주시", "충주시", "괴산군", "단양군", "보은군", "영동군", "옥천군", "음성군", "증평군", "진천군"],
    "충청남도": ["계룡시", "공주시", "논산시", "당진시", "보령시", "서산시", "아산시", "천안시", "금산군", "부여군", "서천군", "예산군", "청양군", "태안군", "홍성군"],
    "전라북도": ["군산시", "김제시", "남원시", "익산시", "전주시", "정읍시", "고창군", "무주군", "부안군", "순창군", "완주군", "임실군", "장수군", "진안군"],
    "전라남도": ["광양시", "나주시", "목포시", "순천시", "여수시", "강진군", "고흥군", "곡성군", "구례군", "담양군", "무안군", "보성군", "신안군", "영광군", "영암군", "완도군", "장성군", "장흥군", "진도군", "함평군", "해남군", "화순군"],
    "경상북도": ["경산시", "경주시", "구미시", "김천시", "문경시", "상주시", "안동시", "영주시", "영천시", "포항시", "고령군", "군위군", "봉화군", "성주군", "영덕군", "영양군", "예천군", "울릉군", "울진군", "의성군", "청도군", "청송군", "칠곡군"],
    "경상남도": ["거제시", "김해시", "마산시", "밀양시", "사천시", "양산시", "진주시", "진해시", "창원시", "통영시", "거창군", "고성군", "남해군", "산청군", "의령군", "창녕군", "하동군", "함안군", "함양군", "합천군"],
    "제주특별자치도": ["제주시", "서귀포시"]
  };

  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  
  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      title: "",
      storeName: "",
      description: "",
      originalPrice: "",
      discountPrice: "",
      category: "가전/가구",
      websiteUrl: "",
      address: "",
      region: "",
      city: "",
      saleStartDate: "",
      saleEndDate: "",
    },
  });

  // 지역 선택 핸들러
  const handleRegionChange = (region: string) => {
    setSelectedRegion(region);
    form.setValue('region', region);
    form.setValue('city', ''); // 지역 변경시 시/군/구 초기화
    if (region && regions[region as keyof typeof regions]) {
      setAvailableCities(regions[region as keyof typeof regions]);
    } else {
      setAvailableCities([]);
    }
  };

  // 시/군/구 선택 핸들러
  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    form.setValue('city', city);
  };
  
  // 모든 필수 정보가 입력되었는지 확인
  const watchedValues = form.watch();
  const isFormValid = imagePreview && 
    watchedValues.title && 
    watchedValues.storeName && 
    watchedValues.description && 
    watchedValues.originalPrice && 
    watchedValues.discountPrice && 
    watchedValues.category;
  
  const uploadDiscount = useMutation({
    mutationFn: async (data: FormData) => {
      return apiRequest('POST', '/api/discounts', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/discounts'] });
      toast({
        title: "업로드 성공",
        description: "할인 정보가 성공적으로 공유되었습니다!",
      });
      resetForm();
      onClose();
    },
    onError: (error: any) => {
      console.error('Upload error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        data: error.response?.data,
        status: error.response?.status
      });
      
      const errorMessage = error.response?.data?.error || error.message || "상품 등록 중 오류가 발생했습니다.";
      const statusCode = error.response?.status;
      
      // Check specific error cases
      if (statusCode === 403 && errorMessage.includes('프리미엄')) {
        toast({
          title: "프리미엄 회원 전용",
          description: errorMessage,
          variant: "destructive",
        });
      } else if (statusCode === 429) {
        toast({
          title: "등록 한도 초과",
          description: errorMessage,
          variant: "destructive",
        });
      } else if (statusCode === 401) {
        toast({
          title: "인증 오류",
          description: "로그인이 필요합니다.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "업로드 실패",
          description: errorMessage,
          variant: "destructive",
        });
      }
    }
  });
  
  // 이미지 크기 조정 함수
  const resizeImage = (file: File, maxWidth: number = 800, maxHeight: number = 600, quality: number = 0.8): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // 비율 계산
        let { width, height } = img;
        
        if (width > height) {
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // 이미지 그리기
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Blob으로 변환
        canvas.toBlob(resolve, 'image/jpeg', quality);
      };
      
      img.onerror = () => resolve(null);
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsProcessingImage(true);
      
      try {
        // 이미지 크기 조정
        const resizedBlob = await resizeImage(file);
        
        if (resizedBlob) {
          // 미리보기용 URL 생성
          const reader = new FileReader();
          reader.onloadend = () => {
            setImagePreview(reader.result as string);
            setIsProcessingImage(false);
          };
          reader.readAsDataURL(resizedBlob);
          
          // 파일 입력 요소의 files를 업데이트
          const resizedFile = new File([resizedBlob], file.name, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          
          // 새로운 FileList 생성
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(resizedFile);
          if (fileInputRef.current) {
            fileInputRef.current.files = dataTransfer.files;
          }
          
          toast({
            title: "이미지 최적화 완료",
            description: "이미지가 앱에 최적화된 해상도로 자동 조정되었습니다.",
          });
        } else {
          setIsProcessingImage(false);
          toast({
            title: "이미지 처리 실패",
            description: "지원하지 않는 이미지 형식입니다.",
            variant: "destructive",
          });
        }
      } catch (error) {
        setIsProcessingImage(false);
        console.error('이미지 처리 중 오류:', error);
        toast({
          title: "이미지 처리 실패",
          description: "이미지를 처리하는 중 오류가 발생했습니다.",
          variant: "destructive",
        });
      }
    }
  };
  
  const openCameraSelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  const openGallerySelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.removeAttribute('capture');
      fileInputRef.current.click();
    }
  };

  // 추가 이미지 업로드 함수들
  const openAdditionalImageSelector = (index: number) => {
    setSelectedAdditionalImageIndex(index);
    if (additionalFileInputRef.current) {
      additionalFileInputRef.current.click();
    }
  };

  const handleAdditionalFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "파일 크기 초과",
        description: "10MB 이하의 이미지만 업로드 가능합니다.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsProcessingImage(true);
      const resizedBlob = await resizeImage(file);
      
      if (resizedBlob && selectedAdditionalImageIndex !== null) {
        // 미리보기용 URL 생성
        const reader = new FileReader();
        reader.onloadend = () => {
          const newAdditionalImages = [...additionalImages];
          newAdditionalImages[selectedAdditionalImageIndex] = reader.result as string;
          setAdditionalImages(newAdditionalImages);
          setIsProcessingImage(false);
        };
        reader.readAsDataURL(resizedBlob);
        
        toast({
          title: "추가 이미지 업로드 완료",
          description: "이미지가 성공적으로 추가되었습니다.",
        });
      } else {
        setIsProcessingImage(false);
        toast({
          title: "이미지 처리 실패",
          description: "지원하지 않는 이미지 형식입니다.",
          variant: "destructive",
        });
      }
    } catch (error) {
      setIsProcessingImage(false);
      console.error('추가 이미지 처리 중 오류:', error);
      toast({
        title: "이미지 처리 실패",
        description: "이미지를 처리하는 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const removeAdditionalImage = (index: number) => {
    const newAdditionalImages = [...additionalImages];
    newAdditionalImages[index] = '';
    setAdditionalImages(newAdditionalImages);
  };
  
  const onSubmit = async (values: UploadFormValues) => {
    console.log('Form submission values:', values);
    
    const formData = new FormData();
    formData.append('title', values.title);
    formData.append('storeName', values.storeName);
    formData.append('description', values.description);
    formData.append('originalPrice', values.originalPrice);
    formData.append('discountPrice', values.discountPrice);
    formData.append('category', values.category);
    if (values.websiteUrl) {
      formData.append('websiteUrl', values.websiteUrl);
    }
    if (values.address) {
      formData.append('address', values.address);
    }
    if (values.saleStartDate) {
      formData.append('saleStartDate', values.saleStartDate);
    }
    if (values.saleEndDate) {
      formData.append('saleEndDate', values.saleEndDate);
    }
    
    // Add region and city fields
    if (selectedRegion && selectedRegion !== 'none') {
      formData.append('region', selectedRegion);
    }
    if (selectedCity && selectedCity !== 'none') {
      formData.append('city', selectedCity);
    }
    
    // Convert base64 to blob if image is present
    if (imagePreview) {
      try {
        const base64Response = await fetch(imagePreview);
        const blob = await base64Response.blob();
        formData.append('image', blob, 'discount-image.jpg');
      } catch (error) {
        console.error('Error processing image:', error);
      }
    }

    // Add additional images for premium users
    if (isPremiumUser && additionalImages.length > 0) {
      for (let i = 0; i < additionalImages.length; i++) {
        if (additionalImages[i]) {
          try {
            const base64Response = await fetch(additionalImages[i]);
            const blob = await base64Response.blob();
            formData.append(`additionalImage${i}`, blob, `additional-image-${i}.jpg`);
          } catch (error) {
            console.error(`Error processing additional image ${i}:`, error);
          }
        }
      }
    }
    
    // Debug: Log FormData contents
    console.log('FormData contents:');
    const entries = formData.entries();
    let entry = entries.next();
    while (!entry.done) {
      console.log(entry.value[0], entry.value[1]);
      entry = entries.next();
    }
    
    uploadDiscount.mutate(formData);
  };
  
  const resetForm = () => {
    form.reset();
    setImagePreview(null);
    setAdditionalImages([]);
    setSelectedCategory('');
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>할인 정보 공유하기</DialogTitle>
          <DialogDescription>
            상품의 할인 정보를 다른 사용자들과 공유해보세요.
          </DialogDescription>
        </DialogHeader>
        <div className="p-3 sm:p-4">
          {/* 카테고리별 공지사항 */}
          {selectedCategory && (
            <div className="mb-4">
              <CategoryNotice categorySlug={
                selectedCategory === '가전/가구' ? 'electronics-furniture' :
                selectedCategory === '패션/미용' ? 'fashion-beauty' :
                selectedCategory === '식료/건강' ? 'food-health' :
                selectedCategory === '컴퓨터/게임' ? 'computer-games' :
                selectedCategory === '여행/스포츠' ? 'travel-sports' :
                selectedCategory === '유아동/키즈' ? 'kids' :
                selectedCategory === '금융' ? 'finance' :
                selectedCategory === '교육' ? 'education' :
                selectedCategory === '반려동물/기타' ? 'pets-other' :
                selectedCategory === '해외직구' ? 'international' : ''
              } />
            </div>
          )}
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* 이미지 업로드 */}
            <div className="mb-4">
              <Label className="block text-sm font-medium mb-2">상품 이미지</Label>
              {imagePreview ? (
                <div className="relative w-full border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <img 
                    src={imagePreview} 
                    alt="상품 미리보기" 
                    className="max-h-40 mx-auto rounded"
                  />
                  <Button 
                    type="button"
                    variant="secondary" 
                    size="sm" 
                    className="absolute top-2 right-2"
                    onClick={() => setImagePreview(null)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : isProcessingImage ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-2"></div>
                  <p className="text-gray-500 text-center">
                    이미지 최적화 중...
                  </p>
                  <p className="text-xs text-gray-400 text-center mt-1">
                    앱에 최적화된 해상도로 자동 조정됩니다
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-20 flex flex-col items-center justify-center space-y-2 border-dashed border-2"
                    onClick={openCameraSelector}
                  >
                    <Camera className="h-6 w-6 text-gray-400" />
                    <span className="text-xs text-gray-600">카메라로 촬영</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-20 flex flex-col items-center justify-center space-y-2 border-dashed border-2"
                    onClick={openGallerySelector}
                  >
                    <ImageIcon className="h-6 w-6 text-gray-400" />
                    <span className="text-xs text-gray-600">갤러리에서 선택</span>
                  </Button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            {/* 프리미엄 회원 추가 이미지 업로드 */}
            {isPremiumUser && (
              <div className="mb-4">
                <Label className="block text-sm font-medium mb-2">
                  추가 이미지 (선택사항) 
                  <span className="text-xs text-orange-600 ml-1">프리미엄 전용 ✨</span>
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {/* 추가 이미지 1 */}
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-2">
                    {additionalImages[0] ? (
                      <div className="relative">
                        <img 
                          src={additionalImages[0]} 
                          alt="추가 이미지 1" 
                          className="w-full h-20 object-cover rounded"
                        />
                        <Button 
                          type="button"
                          variant="secondary" 
                          size="sm" 
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removeAdditionalImage(0)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-20 flex flex-col items-center justify-center text-xs"
                        onClick={() => openAdditionalImageSelector(0)}
                      >
                        <ImageIcon className="h-4 w-4 mb-1" />
                        <span>추가 1</span>
                      </Button>
                    )}
                  </div>
                  
                  {/* 추가 이미지 2 */}
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-2">
                    {additionalImages[1] ? (
                      <div className="relative">
                        <img 
                          src={additionalImages[1]} 
                          alt="추가 이미지 2" 
                          className="w-full h-20 object-cover rounded"
                        />
                        <Button 
                          type="button"
                          variant="secondary" 
                          size="sm" 
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removeAdditionalImage(1)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-20 flex flex-col items-center justify-center text-xs"
                        onClick={() => openAdditionalImageSelector(1)}
                      >
                        <ImageIcon className="h-4 w-4 mb-1" />
                        <span>추가 2</span>
                      </Button>
                    )}
                  </div>
                </div>
                <input
                  ref={additionalFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAdditionalFileSelect}
                  className="hidden"
                />
                <p className="text-xs text-gray-500 mt-1">
                  최대 2장의 추가 이미지를 업로드할 수 있습니다.
                </p>
              </div>
            )}
            
            {/* 제목 */}
            <div className="mb-4">
              <Label htmlFor="title" className="block text-sm font-medium mb-1">제목</Label>
              <Input
                id="title"
                placeholder="예: 아이폰 15 Pro 특가 할인"
                {...form.register('title')}
              />
              {form.formState.errors.title && (
                <p className="text-red-500 text-xs mt-1">{form.formState.errors.title.message}</p>
              )}
            </div>
            
            {/* 상점명 */}
            <div className="mb-4">
              <Label htmlFor="storeName" className="block text-sm font-medium mb-1">상점명</Label>
              <Input
                id="storeName"
                placeholder="예: 애플 스토어, 쿠팡"
                {...form.register('storeName')}
              />
              {form.formState.errors.storeName && (
                <p className="text-red-500 text-xs mt-1">{form.formState.errors.storeName.message}</p>
              )}
            </div>
            
            {/* 카테고리 */}
            <div className="mb-4">
              <Label className="block text-sm font-medium mb-1">카테고리</Label>
              <Select onValueChange={(value) => {
                form.setValue('category', value);
                setSelectedCategory(value);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="카테고리를 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.category && (
                <p className="text-red-500 text-xs mt-1">{form.formState.errors.category.message}</p>
              )}
            </div>
            
            {/* 가격 정보 */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label htmlFor="originalPrice" className="block text-sm font-medium mb-1">원가</Label>
                <Input
                  id="originalPrice"
                  type="number"
                  placeholder="100000"
                  {...form.register('originalPrice')}
                />
                {form.formState.errors.originalPrice && (
                  <p className="text-red-500 text-xs mt-1">{form.formState.errors.originalPrice.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="discountPrice" className="block text-sm font-medium mb-1">할인가</Label>
                <Input
                  id="discountPrice"
                  type="number"
                  placeholder="80000"
                  {...form.register('discountPrice')}
                />
                {form.formState.errors.discountPrice && (
                  <p className="text-red-500 text-xs mt-1">{form.formState.errors.discountPrice.message}</p>
                )}
              </div>
            </div>
            
            {/* 설명 */}
            <div className="mb-4">
              <Label htmlFor="description" className="block text-sm font-medium mb-1">상세 설명</Label>
              <Textarea
                id="description"
                placeholder="할인 상품에 대한 자세한 설명을 입력해주세요..."
                className="min-h-[80px] resize-none"
                {...form.register('description')}
              />
              {form.formState.errors.description && (
                <p className="text-red-500 text-xs mt-1">{form.formState.errors.description.message}</p>
              )}
            </div>
            
            {/* 세일 기간 */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label htmlFor="saleStartDate" className="block text-sm font-medium mb-1">세일 시작일 (선택사항)</Label>
                <Input
                  id="saleStartDate"
                  type="date"
                  {...form.register('saleStartDate')}
                />
              </div>
              <div>
                <Label htmlFor="saleEndDate" className="block text-sm font-medium mb-1">세일 종료일 (선택사항)</Label>
                <Input
                  id="saleEndDate"
                  type="date"
                  {...form.register('saleEndDate')}
                />
              </div>
            </div>

            {/* URL */}
            <div className="mb-4">
              <Label htmlFor="websiteUrl" className="block text-sm font-medium mb-1">상품 URL (선택사항)</Label>
              <Input
                id="websiteUrl"
                type="text"
                placeholder="www.example.com 또는 https://example.com/product"
                {...form.register('websiteUrl')}
              />
              {form.formState.errors.websiteUrl && (
                <p className="text-red-500 text-xs mt-1">{form.formState.errors.websiteUrl.message}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                온라인 상품의 경우 웹사이트 주소나 구매 링크를 추가해주세요.
              </p>
            </div>
            
            {/* 지역 선택 */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Label className="block text-sm font-medium mb-1">지역/시/도</Label>
                <Select onValueChange={handleRegionChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="지역을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">선택 안함</SelectItem>
                    {Object.keys(regions).map((region) => (
                      <SelectItem key={region} value={region}>
                        {region}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="block text-sm font-medium mb-1">시/군/구</Label>
                <Select onValueChange={handleCityChange} disabled={!selectedRegion}>
                  <SelectTrigger>
                    <SelectValue placeholder={selectedRegion ? "시/군/구 선택" : "지역을 먼저 선택하세요"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">선택 안함</SelectItem>
                    {availableCities.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 위치 정보 - 프리미엄 회원 전용 */}
            {isPremiumUser ? (
              <div className="mb-4">
                <Label htmlFor="address" className="block text-sm font-medium mb-1">
                  상세 주소 <span className="text-xs text-purple-600 font-medium">✨ 프리미엄 전용</span>
                </Label>
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-purple-500" />
                  <Input
                    id="address"
                    placeholder="예: 서울특별시 강남구 테헤란로 123"
                    {...form.register('address')}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  정확한 주소를 입력하면 지도에서 위치를 확인할 수 있습니다.
                </p>
              </div>
            ) : (
              <div className="mb-4">
                <Label className="block text-sm font-medium mb-1">위치 정보</Label>
                <div className="bg-gray-100 rounded-lg p-3 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-600">위치 정보 추가</span>
                    <span className="text-xs text-orange-600 font-medium">🔒 프리미엄 회원 전용</span>
                  </div>
                  <Button type="button" variant="ghost" className="text-gray-400" disabled>
                    <MapPin className="h-4 w-4 mr-1" /> 위치 선택
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  프리미엄 회원이 되면 정확한 위치 정보를 추가할 수 있습니다.
                </p>
              </div>
            )}
            
            <div className="flex gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="flex-1"
              >
                취소
              </Button>
              <Button 
                type="submit" 
                className="flex-1"
                disabled={uploadDiscount.isPending || !isFormValid}
              >
                {uploadDiscount.isPending ? "업로드 중..." : 
                 !isFormValid ? "모든 정보를 입력해주세요" : "공유하기"}
              </Button>
            </div>
            
            {!isFormValid && (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">완료해야 할 항목:</p>
                <ul className="text-xs text-gray-500 space-y-1">
                  {!imagePreview && <li>• 상품 이미지 선택</li>}
                  {!watchedValues.title && <li>• 제목 입력</li>}
                  {!watchedValues.storeName && <li>• 상점명 입력</li>}
                  {!watchedValues.category && <li>• 카테고리 선택</li>}
                  {!watchedValues.originalPrice && <li>• 원가 입력</li>}
                  {!watchedValues.discountPrice && <li>• 할인가 입력</li>}
                  {!watchedValues.description && <li>• 상세 설명 입력</li>}
                </ul>
              </div>
            )}
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}