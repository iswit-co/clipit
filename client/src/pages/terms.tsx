import { useState } from 'react';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, FileText, Shield, Users, Bell, Camera, MapPin, CreditCard } from 'lucide-react';

export default function Terms() {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const terms = [
    {
      id: 'service',
      icon: <FileText className="h-5 w-5" />,
      title: '서비스 이용약관',
      content: `
제1조 (목적)
본 약관은 Mallowspace Australia Pty Ltd(이하 "회사")가 제공하는 CLIPIT 서비스의 이용과 관련하여 회사와 이용자간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.

제2조 (정의)
1. "서비스"란 회사가 제공하는 할인정보 공유 플랫폼을 의미합니다.
2. "이용자"란 본 약관에 따라 회사가 제공하는 서비스를 받는 회원 및 비회원을 의미합니다.
3. "회원"이란 회사에 개인정보를 제공하여 회원등록을 한 자로서, 회사의 정보를 지속적으로 제공받으며 회사가 제공하는 서비스를 계속적으로 이용할 수 있는 자를 의미합니다.

제3조 (약관의 효력 및 변경)
1. 본 약관은 서비스를 이용하고자 하는 모든 이용자에 대하여 그 효력을 발생합니다.
2. 회사는 필요하다고 인정되는 경우 본 약관을 변경할 수 있으며, 변경된 약관은 서비스 내 공지사항을 통해 공지합니다.

제4조 (서비스의 제공)
1. 회사는 할인정보 공유, 매장 정보 제공, 커뮤니티 기능 등의 서비스를 제공합니다.
2. 회사는 서비스 개선을 위해 서비스의 일부를 변경할 수 있습니다.

제5조 (이용자의 의무)
1. 이용자는 관계법령, 본 약관의 규정, 이용안내 및 서비스상에 공지한 주의사항을 준수하여야 합니다.
2. 이용자는 허위 정보를 등록하거나 타인의 정보를 도용해서는 안됩니다.
3. 이용자는 저작권 등 타인의 권리를 침해하는 내용을 게시해서는 안됩니다.
      `
    },
    {
      id: 'privacy',
      icon: <Shield className="h-5 w-5" />,
      title: '개인정보처리방침',
      content: `
제1조 (개인정보의 처리목적)
회사는 다음의 목적을 위하여 개인정보를 처리합니다.
1. 회원가입 및 관리
2. 서비스 제공
3. 고객상담 및 불만처리
4. 마케팅 및 광고에의 활용

제2조 (처리하는 개인정보의 항목)
1. 필수항목: 이메일, 닉네임, 프로필 이미지
2. 선택항목: 위치정보, 관심 카테고리
3. 자동생성정보: 접속 로그, 쿠키, 접속 IP 정보

제3조 (개인정보의 처리 및 보유기간)
1. 개인정보는 수집·이용에 관한 동의일로부터 개인정보의 수집·이용목적을 달성할 때까지 처리됩니다.
2. 회원탈퇴 시 개인정보는 즉시 파기됩니다.

제4조 (개인정보의 제3자 제공)
회사는 이용자의 개인정보를 원칙적으로 외부에 제공하지 않습니다. 다만, 법령에 의한 요구가 있는 경우는 예외로 합니다.

제5조 (개인정보의 안전성 확보조치)
회사는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고 있습니다.
1. 관리적 조치: 내부관리계획 수립·시행, 정기적 직원 교육
2. 기술적 조치: 개인정보처리시스템 등의 접근권한 관리, 접근통제시스템 설치
3. 물리적 조치: 전산실, 자료보관실 등의 접근통제
      `
    },
    {
      id: 'community',
      icon: <Users className="h-5 w-5" />,
      title: '커뮤니티 이용규칙',
      content: `
제1조 (게시물 작성 규칙)
1. 할인정보는 정확하고 최신의 정보여야 합니다.
2. 허위 할인정보 게시 시 계정 제재를 받을 수 있습니다.
3. 개인정보가 포함된 내용은 게시할 수 없습니다.

제2조 (금지행위)
다음 각 호의 행위는 금지됩니다.
1. 타인을 비방하거나 중상모략하는 내용
2. 음란하거나 청소년에게 유해한 내용
3. 범죄와 결부된다고 객관적으로 인정되는 내용
4. 타인의 저작권 등 지적재산권을 침해하는 내용
5. 바이러스나 악성코드를 포함한 내용
6. 광고나 홍보를 목적으로 하는 상업적 내용

제3조 (게시물 관리)
1. 회사는 법령과 본 규칙에 위반되는 게시물을 사전통지 없이 삭제할 수 있습니다.
2. 게시물로 인한 법적 책임은 게시자에게 있습니다.

제4조 (신고 및 제재)
1. 부적절한 게시물을 발견한 경우 신고 기능을 이용할 수 있습니다.
2. 규칙 위반 시 경고, 게시물 삭제, 계정 정지 등의 제재를 받을 수 있습니다.
      `
    },
    {
      id: 'location',
      icon: <MapPin className="h-5 w-5" />,
      title: '위치정보 이용약관',
      content: `
제1조 (목적)
본 약관은 위치정보의 보호 및 이용 등에 관한 법률에 따라 개인위치정보를 안전하게 처리하고 이용자의 권익 보호를 위한 사항을 규정함을 목적으로 합니다.

제2조 (위치정보의 수집방법 및 이용목적)
1. 수집방법: GPS, 네트워크 기반 위치정보
2. 이용목적:
   - 현재 위치 기반 할인정보 제공
   - 매장까지의 거리 표시
   - 지도 서비스 제공

제3조 (개인위치정보의 이용·제공)
1. 회사는 이용자의 동의 없이 개인위치정보를 제3자에게 제공하지 않습니다.
2. 위치정보는 서비스 제공 목적으로만 이용됩니다.

제4조 (개인위치정보의 보유기간)
개인위치정보는 수집된 때로부터 즉시 서비스 제공을 위해서만 이용되며, 목적 달성 후 즉시 파기됩니다.

제5조 (손해배상)
회사가 위치정보의 보호 및 이용 등에 관한 법률 제15조 내지 제26조의 규정을 위반한 행위로 이용자에게 손해가 발생한 경우 이용자는 회사에 대하여 손해배상을 청구할 수 있습니다.
      `
    },
    {
      id: 'payment',
      icon: <CreditCard className="h-5 w-5" />,
      title: '결제 및 환불정책',
      content: `
제1조 (유료서비스)
1. 회사는 프리미엄 멤버십 등 유료서비스를 제공할 수 있습니다.
2. 유료서비스의 이용료는 서비스 페이지에 명시된 금액을 따릅니다.

제2조 (결제수단)
결제수단은 다음과 같습니다.
1. 신용카드
2. 체크카드
3. PayPal
4. 기타 회사가 제공하는 결제수단

제3조 (환불정책)
1. 이용자는 유료서비스 구매 후 7일 이내에 환불을 요청할 수 있습니다.
2. 단, 이미 사용한 서비스에 대해서는 환불이 제한될 수 있습니다.
3. 환불 요청은 고객센터를 통해 접수할 수 있습니다.

제4조 (자동결제)
1. 정기결제 서비스의 경우 이용자가 해지하기 전까지 자동으로 결제됩니다.
2. 자동결제 해지는 다음 결제일 3일 전까지 요청해야 합니다.

제5조 (면책사항)
회사는 결제과정에서 발생하는 기술적 오류나 제3자 결제시스템의 문제로 인한 손해에 대해 책임을 지지 않습니다.
      `
    },
    {
      id: 'marketing',
      icon: <Bell className="h-5 w-5" />,
      title: '마케팅 정보 수신동의',
      content: `
제1조 (마케팅 정보의 정의)
마케팅 정보란 회사가 제공하는 서비스와 관련된 각종 정보 및 광고를 의미합니다.

제2조 (수신동의)
1. 이용자는 마케팅 정보 수신에 대해 동의하거나 거부할 수 있습니다.
2. 마케팅 정보 수신 거부 시에도 서비스 이용에는 제한이 없습니다.

제3조 (제공방법)
마케팅 정보는 다음의 방법으로 제공됩니다.
1. 이메일
2. SMS
3. 푸시 알림
4. 서비스 내 알림

제4조 (수신동의 철회)
1. 이용자는 언제든지 마케팅 정보 수신동의를 철회할 수 있습니다.
2. 수신동의 철회는 설정 메뉴 또는 각 마케팅 정보에 포함된 수신거부 링크를 통해 가능합니다.

제5조 (개인정보의 이용)
마케팅 정보 제공을 위해 수집된 개인정보는 해당 목적으로만 이용되며, 수신동의 철회 시 즉시 파기됩니다.
      `
    }
  ];

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <Header title="약관 및 정책" showBackButton />
      
      <main className="pt-24 pb-20">
        <div className="px-4">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">약관 및 정책</h1>
            <p className="text-gray-600">CLIPIT 서비스 이용을 위한 약관과 정책을 확인하세요.</p>
          </div>

          <div className="space-y-3">
            {terms.map((term) => (
              <div key={term.id} className="bg-white rounded-lg shadow-sm">
                <Button
                  variant="ghost"
                  className="w-full justify-between px-4 py-4 text-left rounded-lg h-auto"
                  onClick={() => toggleSection(term.id)}
                >
                  <div className="flex items-center">
                    <div className="text-gray-600 mr-3">
                      {term.icon}
                    </div>
                    <span className="text-gray-900 font-medium">{term.title}</span>
                  </div>
                  {expandedSection === term.id ? (
                    <ChevronUp className="h-5 w-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-gray-400" />
                  )}
                </Button>
                
                {expandedSection === term.id && (
                  <div className="px-4 pb-4 border-t border-gray-100">
                    <div className="pt-4 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                      {term.content}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 문의 안내 */}
          <div className="mt-8 bg-blue-50 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">약관 관련 문의</h3>
            <p className="text-sm text-blue-700 mb-3">
              약관이나 정책에 대해 궁금한 점이 있으시면 언제든지 문의해주세요.
            </p>
            <div className="text-sm text-blue-700">
              <p><strong>이메일:</strong> support@clipit.co.kr</p>
              <p><strong>운영시간:</strong> 평일 09:00 - 18:00</p>
            </div>
          </div>
        </div>
      </main>
      
      <BottomNavigation />
    </div>
  );
}