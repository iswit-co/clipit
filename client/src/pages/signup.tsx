import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Crown, Camera, MapPin, Check, ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import BottomNavigation from '@/components/bottom-navigation';
import { GoogleLoginButton } from '@/components/GoogleLoginButton';

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleGoogleLoginSuccess = () => {
    toast({
      title: "구글 로그인 성공",
      description: "CLIPIT에 오신 것을 환영합니다!",
    });
    setLocation('/');
  };

  const handleGoogleLoginError = (error: Error) => {
    console.error('Google login error:', error);
    toast({
      title: "구글 로그인 실패",
      description: "로그인 중 오류가 발생했습니다.",
      variant: "destructive"
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm p-4 flex items-center">
        <Link href="/" className="mr-4">
          <ArrowLeft className="w-6 h-6 text-gray-600" />
        </Link>
        <h1 className="text-lg font-semibold">로그인/회원가입</h1>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          
          {/* Welcome Card */}
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mb-4">
                <Crown className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl">할인정보 플랫폼에 오신 것을 환영합니다!</CardTitle>
              <CardDescription className="text-base">
                구글 로그인으로 빠르게 가입하고, 최신 할인 정보를 함께 공유해보세요.
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Membership Benefits */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">멤버십 혜택</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">무료</div>
                  <div className="text-sm text-gray-600">모든 회원</div>
                  <ul className="text-xs mt-2 space-y-1 text-left">
                    <li className="flex items-center justify-center">
                      <Camera className="w-3 h-3 mr-1" />
                      사진 1장
                    </li>
                    <li className="text-center">기본 기능</li>
                  </ul>
                </div>
                <div className="relative text-center p-3 bg-gray-100 rounded-lg border-2 border-gray-200 grayscale opacity-75">
                  <div className="absolute top-2 right-2 bg-gray-500 text-white text-xs px-2 py-1 rounded-full">
                    준비중
                  </div>
                  <div className="text-2xl font-bold text-gray-600">프리미엄</div>
                  <ul className="text-xs mt-2 space-y-1 text-left">
                    <li className="text-center">1주일 광고 게재</li>
                    <li className="flex items-center justify-center">
                      <Camera className="w-3 h-3 mr-1" />
                      사진 3장
                    </li>
                    <li className="flex items-center justify-center">
                      <MapPin className="w-3 h-3 mr-1" />
                      지도 표시
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Google Login Button */}
          <Card>
            <CardContent className="pt-6">
              <GoogleLoginButton
                onSuccess={handleGoogleLoginSuccess}
                onError={handleGoogleLoginError}
              />
              
              <div className="mt-4 space-y-2">
                <div className="flex items-center text-sm text-green-600">
                  <Check className="w-4 h-4 mr-2" />
                  간편하고 안전한 로그인
                </div>
                <div className="flex items-center text-sm text-green-600">
                  <Check className="w-4 h-4 mr-2" />
                  개인정보 보호
                </div>
                <div className="flex items-center text-sm text-green-600">
                  <Check className="w-4 h-4 mr-2" />
                  즉시 이용 가능
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Features Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">주요 기능</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <Camera className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium">할인 정보 공유</div>
                    <div className="text-gray-500">사진으로 쉽게</div>
                  </div>
                </div>
                
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <MapPin className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <div className="font-medium">위치 기반</div>
                    <div className="text-gray-500">주변 할인정보</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="text-center text-xs text-gray-500">
            가입함으로써 서비스 이용약관 및 개인정보처리방침에 동의합니다.
          </div>
        </div>
      </div>
      
      {/* 하단 네비게이션 추가 */}
      <BottomNavigation />
    </div>
  );
}