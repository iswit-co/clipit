import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PayPalButton from '@/components/PayPalButton';
import { Check, Star, MapPin, Camera, Clock } from 'lucide-react';

export default function Membership() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const membershipPlans = [
    {
      id: 'free',
      name: '무료 회원',
      price: '0',
      period: '영구',
      features: [
        '사진 업로드 1장',
        '기본 할인 정보 공유',
        '댓글 및 좋아요 기능',
        '키워드 알림 설정',
        '게시글 7일 보관'
      ],
      limitations: [
        '지도 위치 표시 불가',
        '추가 사진 업로드 불가'
      ],
      current: true
    },
    {
      id: 'premium',
      name: '프리미엄 회원',
      price: '50,000',
      period: '주',
      features: [
        '사진 업로드 최대 3장',
        '구글 지도 위치 표시',
        '1주일 광고 게재',
        '모든 무료 회원 기능',
        '우선 고객 지원'
      ],
      popular: true
    },
    {
      id: 'business',
      name: '비즈니스 회원',
      price: '100,000',
      period: '주',
      features: [
        '사진 업로드 최대 5장',
        '구글 지도 위치 표시',
        '비즈니스 태그 표시',
        '고급 분석 도구',
        '2주일 광고 게재',
        '모든 프리미엄 기능'
      ]
    }
  ];

  const handleUpgrade = (planId: string) => {
    setSelectedPlan(planId);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-8 px-3 sm:px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
            멤버십 플랜 선택
          </h1>
          <p className="text-sm sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto">
            더 많은 기능으로 할인 정보를 효과적으로 공유하세요
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {membershipPlans.map((plan) => (
            <Card 
              key={plan.id} 
              className={`relative ${plan.popular ? 'border-blue-500 shadow-xl scale-105' : ''} ${plan.current ? 'border-green-500' : ''}`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white">
                  <Star className="w-3 h-3 mr-1" />
                  인기
                </Badge>
              )}
              {plan.current && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500 text-white">
                  현재 플랜
                </Badge>
              )}
              
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-4xl font-bold">{plan.id === 'free' ? '무료' : `₩${plan.price}`}</span>
                  {plan.id !== 'free' && <span className="text-gray-500">/{plan.period}</span>}
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold text-green-600 mb-3 flex items-center">
                    <Check className="w-4 h-4 mr-2" />
                    포함된 기능
                  </h4>
                  <ul className="space-y-2">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.limitations && (
                  <div>
                    <h4 className="font-semibold text-red-600 mb-3">제한사항</h4>
                    <ul className="space-y-2">
                      {plan.limitations.map((limitation, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                          <div className="w-2 h-2 bg-red-400 rounded-full mt-2 flex-shrink-0" />
                          <span>{limitation}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-4">
                  {plan.id === 'free' ? (
                    <Button disabled className="w-full" variant="outline">
                      현재 플랜
                    </Button>
                  ) : selectedPlan === plan.id ? (
                    <div className="space-y-4">
                      <PayPalButton 
                        amount={plan.price}
                        currency="USD"
                        intent="CAPTURE"
                      />
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setSelectedPlan(null)}
                      >
                        취소
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      className="w-full"
                      onClick={() => handleUpgrade(plan.id)}
                    >
                      업그레이드
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-16 bg-white rounded-lg p-8 shadow-lg">
          <h2 className="text-2xl font-bold text-center mb-8">멤버십 비교</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-4 px-2">기능</th>
                  <th className="text-center py-4 px-2">무료</th>
                  <th className="text-center py-4 px-2">프리미엄</th>
                  <th className="text-center py-4 px-2">비즈니스</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="py-4 px-2 flex items-center">
                    <Camera className="w-4 h-4 mr-2" />
                    사진 업로드
                  </td>
                  <td className="text-center py-4 px-2">1장</td>
                  <td className="text-center py-4 px-2">최대 3장</td>
                  <td className="text-center py-4 px-2">최대 3장</td>
                </tr>
                <tr>
                  <td className="py-4 px-2 flex items-center">
                    <MapPin className="w-4 h-4 mr-2" />
                    지도 위치 표시
                  </td>
                  <td className="text-center py-4 px-2">❌</td>
                  <td className="text-center py-4 px-2">✅</td>
                  <td className="text-center py-4 px-2">✅</td>
                </tr>
                <tr>
                  <td className="py-4 px-2 flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    게시글 보관기간
                  </td>
                  <td className="text-center py-4 px-2">7일</td>
                  <td className="text-center py-4 px-2">7일</td>
                  <td className="text-center py-4 px-2">7일</td>
                </tr>
                <tr>
                  <td className="py-4 px-2">비즈니스 태그</td>
                  <td className="text-center py-4 px-2">❌</td>
                  <td className="text-center py-4 px-2">❌</td>
                  <td className="text-center py-4 px-2">✅</td>
                </tr>
                <tr>
                  <td className="py-4 px-2">고급 분석</td>
                  <td className="text-center py-4 px-2">❌</td>
                  <td className="text-center py-4 px-2">❌</td>
                  <td className="text-center py-4 px-2">✅</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>모든 결제는 PayPal을 통해 안전하게 처리됩니다.</p>
          <p>언제든지 멤버십을 변경하거나 취소할 수 있습니다.</p>
        </div>
      </div>
    </div>
  );
}