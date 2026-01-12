import { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { HelpCircle, Mail, Phone, MessageCircle, ChevronRight, Send } from 'lucide-react';

export default function CustomerSupport() {
  const [location] = useLocation();
  const [selectedTab, setSelectedTab] = useState('faq');
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    category: '',
    subject: '',
    message: ''
  });
  const { toast } = useToast();

  // Check URL parameters to set initial tab
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab');
    if (tab === 'contact') {
      setSelectedTab('contact');
    }
  }, [location]);

  const faqs = [
    {
      category: '앱 사용법',
      items: [
        {
          question: 'CLIPIT은 어떤 앱인가요?',
          answer: 'CLIPIT은 사용자들이 발견한 할인 정보를 실시간으로 공유하고 찾을 수 있는 플랫폼입니다. 매장의 특가 상품, 할인 쿠폰, 이벤트 정보 등을 사진과 함께 업로드하여 다른 사용자들과 공유할 수 있습니다.'
        },
        {
          question: '할인 정보는 어떻게 업로드하나요?',
          answer: '하단 네비게이션의 "+" 버튼을 눌러 할인 정보를 업로드할 수 있습니다. 상품 사진, 제목, 매장명, 원가/할인가, 카테고리 등을 입력하고 위치 정보를 추가하면 됩니다.'
        },
        {
          question: '지도에서 내 주변 할인 정보를 어떻게 찾나요?',
          answer: '하단 네비게이션의 "내 주변" 메뉴를 선택하면 GPS를 기반으로 현재 위치 주변의 할인 정보를 지도에서 확인할 수 있습니다.'
        },
        {
          question: '카테고리별로 할인 정보를 찾고 싶어요.',
          answer: '홈화면 상단의 카테고리 아이콘을 클릭하거나, 메뉴에서 "전체 카테고리"를 선택하여 가전/가구, 패션/뷰티, 식품/건강 등 원하는 카테고리별 할인 정보를 찾을 수 있습니다.'
        }
      ]
    },
    {
      category: '멤버십 및 혜택',
      items: [
        {
          question: '프리미엄 멤버십의 혜택은 무엇인가요?',
          answer: '프리미엄 멤버십은 최대 3장의 추가 이미지 업로드, 프리미엄 특가존 전용 노출, 할인 종료 권한, 우선 고객지원 등의 혜택을 제공합니다.'
        },
        {
          question: '무료 회원과 프리미엄 회원의 차이점은?',
          answer: '무료 회원은 기본적인 할인 정보 공유 및 검색 기능을 이용할 수 있으며, 프리미엄 회원은 추가 이미지 업로드, 전용 특가존 노출, 고급 기능 등을 이용할 수 있습니다.'
        },
        {
          question: '프리미엄 멤버십은 어떻게 가입하나요?',
          answer: '마이페이지에서 "프리미엄 가입하기" 버튼을 클릭하여 결제하시면 바로 프리미엄 혜택을 이용할 수 있습니다.'
        }
      ]
    },
    {
      category: '포인트 및 리워드',
      items: [
        {
          question: '포인트는 어떻게 적립되나요?',
          answer: '할인 정보 업로드, 다른 사용자의 좋아요 받기, 댓글 작성 등의 활동을 통해 포인트를 적립할 수 있습니다.'
        },
        {
          question: '적립된 포인트는 어떻게 사용하나요?',
          answer: '적립된 포인트는 프리미엄 멤버십 할인, 특별 혜택 교환 등에 사용할 수 있습니다. 자세한 내용은 마이페이지의 포인트 내역에서 확인하세요.'
        }
      ]
    },
    {
      category: '계정 및 보안',
      items: [
        {
          question: '회원가입은 어떻게 하나요?',
          answer: '카카오 계정으로 간편하게 회원가입할 수 있습니다. 첫 실행 시 카카오 로그인을 선택하시면 자동으로 회원가입이 완료됩니다.'
        },
        {
          question: '개인정보는 안전하게 보호되나요?',
          answer: '네, CLIPIT은 개인정보보호법에 따라 사용자의 개인정보를 안전하게 보호하고 있습니다. 수집된 정보는 서비스 제공 목적으로만 사용됩니다.'
        },
        {
          question: '계정을 삭제하고 싶어요.',
          answer: '계정 삭제를 원하시면 고객센터로 문의해 주세요. 계정 삭제 시 모든 데이터가 영구적으로 삭제되며 복구할 수 없습니다.'
        }
      ]
    },
    {
      category: '기술적 문제',
      items: [
        {
          question: '앱이 느리거나 오류가 발생해요.',
          answer: '앱을 완전히 종료한 후 다시 실행해보세요. 문제가 지속되면 앱을 최신 버전으로 업데이트하거나 기기를 재시작해보세요.'
        },
        {
          question: '사진 업로드가 안 돼요.',
          answer: '카메라 및 저장소 권한이 허용되어 있는지 확인해주세요. 네트워크 연결 상태도 확인하시고, 이미지 크기가 너무 크지 않은지 확인해보세요.'
        },
        {
          question: '위치 정보가 정확하지 않아요.',
          answer: '위치 서비스가 활성화되어 있는지 확인하고, GPS 신호가 약한 실내에서는 정확도가 떨어질 수 있습니다. 야외에서 다시 시도해보세요.'
        }
      ]
    }
  ];

  // Support message submission mutation
  const submitMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await fetch('/api/support-messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      
      return response.json();
    },
    onSuccess: () => {
      const toastInstance = toast({
        title: "문의 접수 완료",
        description: "문의사항을 접수했습니다. 24시간 이내에 답변드리겠습니다.",
      });
      
      // Auto-dismiss after 3 seconds
      setTimeout(() => {
        toastInstance.dismiss();
      }, 3000);
      setContactForm({
        name: '',
        email: '',
        category: '',
        subject: '',
        message: ''
      });
    },
    onError: (error: any) => {
      console.error('Support message error:', error);
      toast({
        title: "오류 발생",
        description: "문의 전송 중 오류가 발생했습니다. 다시 시도해주세요.",
        variant: "destructive",
      });
    },
  });

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!contactForm.name || !contactForm.email || !contactForm.category || !contactForm.subject || !contactForm.message) {
      toast({
        title: "입력 오류",
        description: "모든 필드를 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    submitMessageMutation.mutate(contactForm);
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <Header title="고객센터" showBackButton={true} />
      
      <main className="pt-16 pb-20 px-3 sm:px-4 max-w-full overflow-x-hidden">
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4 sm:mb-6 h-auto">
            <TabsTrigger value="faq" className="flex items-center gap-1 sm:gap-2 p-2 sm:p-3 text-xs sm:text-sm">
              <HelpCircle className="h-3 w-3 sm:h-4 sm:w-4" />
              자주 묻는 질문
            </TabsTrigger>
            <TabsTrigger value="contact" className="flex items-center gap-1 sm:gap-2 p-2 sm:p-3 text-xs sm:text-sm">
              <MessageCircle className="h-3 w-3 sm:h-4 sm:w-4" />
              문의하기
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="faq" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader className="px-3 sm:px-6 py-3 sm:py-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <HelpCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                  자주 묻는 질문
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  CLIPIT 이용에 관한 궁금한 점들을 확인해보세요.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                {faqs.map((category, categoryIndex) => (
                  <div key={categoryIndex} className="mb-4 sm:mb-6">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3 pb-2 border-b">
                      {category.category}
                    </h3>
                    <Accordion type="single" collapsible className="w-full">
                      {category.items.map((faq, faqIndex) => (
                        <AccordionItem key={faqIndex} value={`${categoryIndex}-${faqIndex}`}>
                          <AccordionTrigger className="text-left text-sm sm:text-base py-3 sm:py-4">
                            {faq.question}
                          </AccordionTrigger>
                          <AccordionContent className="text-gray-600 leading-relaxed text-xs sm:text-sm">
                            {faq.answer}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="contact" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader className="px-3 sm:px-6 py-3 sm:py-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Mail className="h-4 w-4 sm:h-5 sm:w-5" />
                  문의하기
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  궁금한 점이나 문제가 있으시면 언제든 연락주세요.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <form onSubmit={handleContactSubmit} className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <Label htmlFor="name" className="text-sm">이름 *</Label>
                      <Input
                        id="name"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({...contactForm, name: e.target.value})}
                        placeholder="성명을 입력하세요"
                        required
                        className="h-9 sm:h-10 text-sm sm:text-base"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email" className="text-sm">이메일 *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({...contactForm, email: e.target.value})}
                        placeholder="답변받을 이메일"
                        required
                        className="h-9 sm:h-10 text-sm sm:text-base"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="category" className="text-sm">문의 유형 *</Label>
                    <Select value={contactForm.category} onValueChange={(value) => setContactForm({...contactForm, category: value})}>
                      <SelectTrigger className="h-9 sm:h-10 text-sm sm:text-base">
                        <SelectValue placeholder="문의 유형을 선택하세요" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="app">앱 사용 문의</SelectItem>
                        <SelectItem value="membership">멤버십 문의</SelectItem>
                        <SelectItem value="technical">기술적 문제</SelectItem>
                        <SelectItem value="account">계정 관련</SelectItem>
                        <SelectItem value="payment">결제 문의</SelectItem>
                        <SelectItem value="report">신고/제재</SelectItem>
                        <SelectItem value="suggestion">개선 제안</SelectItem>
                        <SelectItem value="other">기타</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="subject" className="text-sm">제목 *</Label>
                    <Input
                      id="subject"
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({...contactForm, subject: e.target.value})}
                      placeholder="문의 제목을 입력하세요"
                      required
                      className="h-9 sm:h-10 text-sm sm:text-base"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="message" className="text-sm">문의 내용 *</Label>
                    <Textarea
                      id="message"
                      value={contactForm.message}
                      onChange={(e) => setContactForm({...contactForm, message: e.target.value})}
                      placeholder="상세한 문의 내용을 입력해주세요."
                      rows={5}
                      required
                      className="text-sm sm:text-base resize-none"
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full h-10 sm:h-11 text-sm sm:text-base mt-2 sm:mt-4"
                    disabled={submitMessageMutation.isPending}
                  >
                    {submitMessageMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        전송 중...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Send className="h-4 w-4" />
                        문의 전송
                      </div>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="px-3 sm:px-6 py-3 sm:py-6">
                <CardTitle className="text-base sm:text-lg">기타 연락처</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-3 sm:px-6">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-gray-500" />
                  <span className="text-xs sm:text-sm">support@clipit.co.kr</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <Phone className="h-3 w-3 sm:h-4 sm:w-4 text-gray-500" />
                  <span className="text-xs sm:text-sm">평일 09:00-18:00 (주말, 공휴일 제외)</span>
                </div>
                <div className="text-xs text-gray-500 mt-2 sm:mt-3">
                  문의 답변은 영업일 기준 24시간 이내에 답변드립니다.
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      
      <BottomNavigation />
    </div>
  );
}