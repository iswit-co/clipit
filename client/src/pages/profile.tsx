import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import UploadModal from '@/components/upload-modal';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Heart, History, Settings, Upload, User, LogOut, Edit, HelpCircle, MessageCircle, FileText, Building, ChevronDown, ChevronUp, Shield, Camera, Bell, Users, UserPlus, UserMinus, Trash2, Crown, ArrowLeft } from 'lucide-react';
import { Discount } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface UserProfile {
  id: number;
  username: string;
  profileImage?: string;
  kakaoId?: string;
  totalUploads: number;
  totalLikes: number;
  totalSaved: number;
  followers?: number;
  following?: number;
  membershipType?: string;
  membershipExpiry?: string;
}

interface UserUpload {
  id: number;
  title: string;
  imageUrl: string;
  storeName: string;
  originalPrice: number;
  discountPrice: number;
  likes: number;
  createdAt: string;
  isDiscountEnded?: boolean;
  discountEndedBy?: string;
  discountEndedAt?: string;
}

export default function Profile() {
  const [selectedTab, setSelectedTab] = useState('uploads');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showBusinessInfo, setShowBusinessInfo] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedUsername, setEditedUsername] = useState('');
  const [editedBio, setEditedBio] = useState('안녕하세요! CLIPIT에서 좋은 할인 정보를 공유하고 있습니다 🛍️');
  const [currentUsername, setCurrentUsername] = useState('');
  const [currentBio, setCurrentBio] = useState('안녕하세요! CLIPIT에서 좋은 할인 정보를 공유하고 있습니다 🛍️');
  const [showSavedItems, setShowSavedItems] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showKeywordAlerts, setShowKeywordAlerts] = useState(false);
  const [inquiryClickCount, setInquiryClickCount] = useState(0);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const [location, setLocation] = useLocation();
  
  const { data: userProfile, isLoading: isProfileLoading } = useQuery<UserProfile>({
    queryKey: ['/api/user/profile'],
    enabled: isAuthenticated,
  });

  // Debug membership type
  useEffect(() => {
    if (userProfile) {
      console.log('[Profile Debug] User profile loaded:', {
        id: userProfile.id,
        username: userProfile.username,
        membershipType: userProfile.membershipType,
        membershipExpiry: userProfile.membershipExpiry,
        isPremium: userProfile.membershipType === 'PREMIUM' || userProfile.membershipType === 'premium'
      });
    }
  }, [userProfile]);

  // Initialize current values when user profile loads
  useEffect(() => {
    if (userProfile) {
      setCurrentUsername(userProfile.username);
    }
  }, [userProfile]);
  
  const { data: userUploads, isLoading: isUploadsLoading } = useQuery<UserUpload[]>({
    queryKey: ['/api/user/uploads'],
  });
  
  const { data: savedDiscounts, isLoading: isSavedLoading } = useQuery<Discount[]>({
    queryKey: ['/api/user/saved'],
  });
  
  // Function to mask Kakao username
  const maskKakaoUsername = (username: string, isKakaoUser: boolean) => {
    if (!isKakaoUser) return username;
    if (username.length <= 2) return username;
    return username.substring(0, 2) + 'X'.repeat(username.length - 2);
  };

  // Profile image upload mutation
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/user/profile-image', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Failed to upload profile image');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      toast({ title: "성공", description: "프로필 사진이 업데이트되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "프로필 사진 업로드에 실패했습니다.", variant: "destructive" });
    },
  });

  // Handle profile image upload
  const handleProfileImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "오류", description: "파일 크기는 5MB 이하여야 합니다.", variant: "destructive" });
      return;
    }

    const formData = new FormData();
    formData.append('profileImage', file);
    uploadProfileImageMutation.mutate(formData);
  };

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: { username: string; bio: string }) => {
      const response = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });
      if (!response.ok) throw new Error('Failed to update profile');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/profile'] });
      setCurrentUsername(editedUsername);
      setCurrentBio(editedBio);
      setIsEditingProfile(false);
      toast({ title: "성공", description: "프로필이 업데이트되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "프로필 업데이트에 실패했습니다.", variant: "destructive" });
    },
  });

  // Function to save profile changes
  const saveProfileChanges = () => {
    if (!editedUsername.trim()) {
      toast({ title: "오류", description: "사용자명을 입력해주세요.", variant: "destructive" });
      return;
    }
    updateProfileMutation.mutate({ username: editedUsername, bio: editedBio });
  };

  // Delete saved discount mutation
  const deleteSavedDiscountMutation = useMutation({
    mutationFn: async (discountId: number) => {
      const response = await fetch(`/api/user/unsave-discount/${discountId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete saved discount: ${errorText}`);
      }
      return { success: true };
    },
    onSuccess: (_, discountId) => {
      // Immediately invalidate and refetch saved discounts
      queryClient.invalidateQueries({ queryKey: ['/api/user/saved'] });
      queryClient.refetchQueries({ queryKey: ['/api/user/saved'] });
      toast({ title: "삭제 완료", description: "저장한 할인이 삭제되었습니다." });
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({ title: "삭제 실패", description: "다시 시도해주세요.", variant: "destructive" });
    },
  });

  // Handle delete saved discount
  const handleDeleteSavedDiscount = (discountId: number, title: string) => {
    if (confirm(`"${title}" 상품을 저장 목록에서 삭제하시겠습니까?`)) {
      deleteSavedDiscountMutation.mutate(discountId);
    }
  };

  // Admin login handler
  const handleAdminLogin = async () => {
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: adminId,
          password: adminPassword
        }),
      });

      if (response.ok) {
        toast({
          title: "관리자 로그인 성공",
          description: "관리자 모드로 이동합니다.",
        });
        setShowAdminLogin(false);
        setAdminId('');
        setAdminPassword('');
        // Navigate to admin page
        setLocation('/admin');
      } else {
        toast({
          title: "로그인 실패",
          description: "관리자 ID 또는 비밀번호가 올바르지 않습니다.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Admin login error:', error);
      toast({
        title: "로그인 실패",
        description: "로그인 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    }
  };
  
  const isLoading = isProfileLoading || isUploadsLoading || isSavedLoading;
  
  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <div className="bg-white shadow-sm border-b sticky top-0 z-30">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              className="p-1 mr-1"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-bold text-gray-900">마이페이지</h1>
          </div>
        </div>
      </div>
      
      <main className="pt-20 pb-20 max-w-full overflow-x-hidden">
        <div className="px-3 sm:px-4 mb-4 sm:mb-6">
          {isProfileLoading ? (
            <div className="flex items-center">
              <Skeleton className="h-14 w-14 sm:h-16 sm:w-16 rounded-full mr-3 sm:mr-4" />
              <div>
                <Skeleton className="h-4 w-20 sm:h-5 sm:w-24 mb-2" />
                <Skeleton className="h-3 w-32 sm:h-4 sm:w-40" />
              </div>
            </div>
          ) : isAuthenticated && userProfile ? (
            <div className="flex items-center">
              <div className="relative mr-3 sm:mr-4">
                <Avatar className="h-14 w-14 sm:h-16 sm:w-16">
                  <AvatarImage src={userProfile.profileImage} />
                  <AvatarFallback>
                    <User className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                  </AvatarFallback>
                </Avatar>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute -bottom-1 -right-1 h-5 w-5 sm:h-6 sm:w-6 rounded-full p-0 bg-white border border-gray-300 shadow-sm hover:bg-gray-50"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadProfileImageMutation.isPending}
                >
                  <Camera className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageUpload}
                  className="hidden"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center">
                  <h2 className="text-base sm:text-lg font-bold truncate">
                    {currentUsername || userProfile.username}
                  </h2>
                  {(userProfile.membershipType === 'PREMIUM' || userProfile.membershipType === 'premium') && (
                    <div className="ml-2 bg-gradient-to-r from-yellow-400 to-yellow-600 text-white px-2 py-0.5 rounded-full text-xs font-bold flex items-center">
                      <Crown className="h-3 w-3 mr-1" />
                      프리미엄
                    </div>
                  )}
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="ml-2 p-1 sm:p-2"
                    onClick={() => {
                      setEditedUsername(currentUsername || userProfile.username);
                      setEditedBio(currentBio);
                      setIsEditingProfile(true);
                    }}
                  >
                    <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>
                </div>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 line-clamp-2">{currentBio}</p>
                <div className="flex mt-2 text-xs sm:text-sm text-gray-500 space-x-3 sm:space-x-4">
                  <span>업로드 {userProfile.totalUploads}</span>
                  <span>좋아요 {userProfile.totalLikes}</span>
                  <span>저장 {userProfile.totalSaved}</span>
                </div>
                
                {/* 팔로워/팔로잉 통계 */}
                <div className="flex mt-2 space-x-4">
                  <button className="flex items-center space-x-1 text-xs sm:text-sm text-gray-700 hover:text-blue-600 transition-colors">
                    <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span>팔로워 {userProfile.followers || 0}</span>
                  </button>
                  <button className="flex items-center space-x-1 text-xs sm:text-sm text-gray-700 hover:text-blue-600 transition-colors">
                    <UserPlus className="h-3 w-3 sm:h-4 sm:w-4" />
                    <span>팔로잉 {userProfile.following || 0}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
        
        <div className="px-4 mb-6">
          <div className="grid grid-cols-3 gap-3">
            <Link href={isAuthenticated ? "/my-clips" : "/signup"}>
              <div 
                className="bg-gradient-to-br from-pink-500 to-red-500 rounded-2xl p-4 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg active:scale-95"
              >
                <div className="flex flex-col items-center text-white">
                  <div className="bg-white/20 rounded-full p-2 mb-2">
                    <Heart className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium">나의CLIP</span>
                </div>
              </div>
            </Link>
            
            <div 
              className="bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl p-4 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg active:scale-95"
              onClick={() => setShowSettings(true)}
            >
              <div className="flex flex-col items-center text-white">
                <div className="bg-white/20 rounded-full p-2 mb-2">
                  <Settings className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium">설정</span>
              </div>
            </div>
            
            {isAuthenticated ? (
              <div 
                className={`bg-gradient-to-br from-gray-500 to-gray-600 rounded-2xl p-4 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg active:scale-95 ${isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={async () => {
                  if (isLoggingOut) return;
                  if (confirm('로그아웃 하시겠습니까?')) {
                    try {
                      await logout();
                      toast({
                        title: "로그아웃 완료",
                        description: "성공적으로 로그아웃되었습니다.",
                      });
                    } catch (error) {
                      toast({
                        title: "로그아웃 실패",
                        description: "로그아웃 중 오류가 발생했습니다.",
                        variant: "destructive"
                      });
                    }
                  }
                }}
              >
                <div className="flex flex-col items-center text-white">
                  <div className="bg-white/20 rounded-full p-2 mb-2">
                    <LogOut className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium">{isLoggingOut ? '로그아웃 중...' : '로그아웃'}</span>
                </div>
              </div>
            ) : (
              <Link to="/signup" className="block">
                <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-4 cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg active:scale-95">
                  <div className="flex flex-col items-center text-white">
                    <div className="bg-white/20 rounded-full p-2 mb-2">
                      <User className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium">로그인</span>
                  </div>
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* 관리자 전용 섹션 */}
        {userProfile?.id === 4 && (
          <div className="px-4 mb-6">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h3 className="text-red-800 font-medium mb-2 flex items-center">
                <Shield className="h-4 w-4 mr-2" />
                관리자 권한
              </h3>
              <Link href="/admin">
                <Button className="w-full bg-red-600 hover:bg-red-700 text-white">
                  <Shield className="h-4 w-4 mr-2" />
                  관리자 모드
                </Button>
              </Link>
            </div>
          </div>
        )}


        {/* 고객지원 섹션 */}
        <div className="px-4 mt-8 mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">고객지원</h3>
          <div className="bg-white rounded-lg shadow-sm">
            <Link href="/customer-support">
              <Button 
                variant="ghost" 
                className="w-full justify-start px-4 py-4 text-left border-b border-gray-100 rounded-none"
              >
                <HelpCircle className="h-5 w-5 mr-3 text-gray-600" />
                <span className="text-gray-900">고객센터</span>
              </Button>
            </Link>
            <Link href="/customer-support?tab=contact">
              <Button 
                variant="ghost" 
                className="w-full justify-start px-4 py-4 text-left border-b border-gray-100 rounded-none"
              >
                <MessageCircle className="h-5 w-5 mr-3 text-gray-600" />
                <span className="text-gray-900">문의하기</span>
              </Button>
            </Link>
            <Link href="/terms">
              <Button 
                variant="ghost" 
                className="w-full justify-start px-4 py-4 text-left rounded-none rounded-b-lg"
              >
                <FileText className="h-5 w-5 mr-3 text-gray-600" />
                <span className="text-gray-900">약관 및 정책</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* CLIPIT 사업자정보 */}
        <div className="px-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm">
            <Button 
              variant="ghost" 
              className="w-full justify-between px-4 py-4 text-left rounded-lg"
              onClick={() => setShowBusinessInfo(!showBusinessInfo)}
            >
              <div className="flex items-center">
                <Building className="h-5 w-5 mr-3 text-gray-600" />
                <span className="text-gray-900 font-medium">CLIPIT 사업자정보</span>
              </div>
              {showBusinessInfo ? (
                <ChevronUp className="h-5 w-5 text-gray-400" />
              ) : (
                <ChevronDown className="h-5 w-5 text-gray-400" />
              )}
            </Button>
            
            {showBusinessInfo && (
              <div className="px-4 pb-4 border-t border-gray-100">
                <div className="pt-4 text-sm text-gray-600 leading-relaxed space-y-1">
                  <p><span className="font-medium">회사명:</span> Mallowspace Australia Pty Ltd</p>
                  <p><span className="font-medium">대표:</span> 강성진</p>
                  <p><span className="font-medium">사업자번호:</span> 48-657-381-498</p>
                  <p><span className="font-medium">주소:</span> 11a George st, North Strathfield NSW 2137 Australia</p>
                  <p>
                    <span className="font-medium">고객문의:</span> 
                    <button 
                      className="text-gray-600 hover:text-gray-800 transition-colors duration-200"
                      onClick={() => {
                        const newCount = inquiryClickCount + 1;
                        setInquiryClickCount(newCount);
                        
                        if (newCount === 5) {
                          setShowAdminLogin(true);
                          setInquiryClickCount(0); // Reset counter
                        }
                      }}
                    >
                      support@clipit.co.kr
                    </button>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 플랫폼 고지사항 */}
        <div className="px-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 leading-relaxed text-center">
              CLIPIT은 할인정보 공유 플랫폼으로 통신판매의 당사자가 아니며, 상품의 거래 및 정보에 대해 책임을 지지 않습니다.
            </p>
          </div>
        </div>
      </main>
      
      <BottomNavigation onUploadClick={() => setShowUploadModal(true)} />
      
      <UploadModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)} 
      />

      {/* Profile Edit Modal */}
      {isEditingProfile && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">프로필 수정</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsEditingProfile(false)}>
                ✕
              </Button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">사용자명</label>
                <input
                  type="text"
                  value={editedUsername}
                  onChange={(e) => setEditedUsername(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">소개</label>
                <textarea
                  value={editedBio}
                  onChange={(e) => setEditedBio(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md"
                  rows={3}
                  placeholder="자신을 소개해보세요"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <Button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  onClick={saveProfileChanges}
                  disabled={updateProfileMutation.isPending}
                >
                  {updateProfileMutation.isPending ? "저장 중..." : "저장"}
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setIsEditingProfile(false)}
                >
                  취소
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 나의CLIP Modal */}
      {showSavedItems && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end z-50">
          <div className="bg-white rounded-t-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">나의CLIP</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowSavedItems(false)}>
                ✕
              </Button>
            </div>
            <div className="p-4">
              <Tabs defaultValue="uploads" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="uploads">내 업로드</TabsTrigger>
                  <TabsTrigger value="saved">저장한 할인</TabsTrigger>
                </TabsList>
                
                <TabsContent value="uploads" className="mt-4">
                  {isUploadsLoading ? (
                    <div className="grid grid-cols-2 gap-3">
                      {Array(4).fill(0).map((_, i) => (
                        <Card key={i} className="overflow-hidden">
                          <Skeleton className="h-32 w-full" />
                          <div className="p-2">
                            <Skeleton className="h-4 w-3/4 mb-2" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : userUploads && userUploads.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {userUploads.map((upload) => (
                        <Card key={upload.id} className={`overflow-hidden ${upload.isDiscountEnded ? 'grayscale opacity-75' : ''}`}>
                          <div className="relative">
                            <img 
                              src={upload.imageUrl} 
                              alt={upload.title}
                              className="w-full h-32 object-cover"
                            />
                            {upload.isDiscountEnded && (
                              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                                <span className="text-white text-xs font-medium">할인 종료</span>
                              </div>
                            )}
                          </div>
                          <div className="p-2">
                            <h4 className="text-sm font-medium line-clamp-2 mb-1">{upload.title}</h4>
                            <p className="text-xs text-gray-500 mb-1">{upload.storeName}</p>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-red-600">
                                {upload.discountPrice.toLocaleString()}원
                              </span>
                              <div className="flex items-center text-xs text-gray-400">
                                <Heart className="h-3 w-3 mr-1" />
                                {upload.likes}
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Upload className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-500">업로드한 할인이 없습니다</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="saved" className="mt-4">
                  {isSavedLoading ? (
                    <div className="grid grid-cols-2 gap-3">
                      {Array(4).fill(0).map((_, i) => (
                        <Card key={i} className="overflow-hidden">
                          <Skeleton className="h-32 w-full" />
                          <div className="p-2">
                            <Skeleton className="h-4 w-3/4 mb-2" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : savedDiscounts && savedDiscounts.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {savedDiscounts.map((discount) => (
                        <Card key={discount.id} className="overflow-hidden">
                          <div className="relative">
                            <img 
                              src={discount.imageUrl} 
                              alt={discount.title}
                              className="w-full h-32 object-cover"
                            />
                            <Button
                              variant="destructive"
                              size="sm"
                              className="absolute top-2 right-2 h-6 w-6 p-0 bg-red-500 hover:bg-red-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSavedDiscount(discount.id, discount.title);
                              }}
                              disabled={deleteSavedDiscountMutation.isPending}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="p-2">
                            <h4 className="text-sm font-medium line-clamp-2 mb-1">{discount.title}</h4>
                            <p className="text-xs text-gray-500 mb-1">{discount.storeName}</p>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-red-600">
                                {discount.discountPrice.toLocaleString()}원
                              </span>
                              <span className="text-xs text-gray-400 line-through">
                                {discount.originalPrice.toLocaleString()}원
                              </span>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Heart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-500">저장한 할인이 없습니다</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">히스토리</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowHistory(false)}>
                ✕
              </Button>
            </div>
            <div className="space-y-3">
              <div className="text-sm text-gray-600 mb-3">최근 본 상품</div>
              {[
                { id: 1, title: '아이패드 프로 11인치', storeName: '애플스토어', viewedAt: '1시간 전' },
                { id: 2, title: 'LG 올레드 TV', storeName: '하이마트', viewedAt: '3시간 전' },
                { id: 3, title: '에르고 오피스 체어', storeName: '이케아', viewedAt: '1일 전' }
              ].map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm">{item.title}</h4>
                    <p className="text-xs text-gray-500">{item.storeName}</p>
                  </div>
                  <span className="text-xs text-gray-400">{item.viewedAt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">설정</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowSettings(false)}>
                ✕
              </Button>
            </div>
            <div className="space-y-4">
              <div className="border-b pb-4">
                <h4 className="font-medium mb-3">알림 설정</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">새로운 할인 정보</span>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">댓글 알림</span>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">좋아요 알림</span>
                    <input type="checkbox" className="rounded" />
                  </div>
                </div>
              </div>
              
              <div className="border-b pb-4">
                <h4 className="font-medium mb-3">개인정보</h4>
                <div className="space-y-2">
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    개인정보 처리방침
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    데이터 다운로드
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-sm text-red-600">
                    계정 삭제
                  </Button>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-3">앱 정보</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>버전</span>
                    <span className="text-gray-500">1.0.0</span>
                  </div>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    이용약관
                  </Button>
                  <Button variant="ghost" className="w-full justify-start text-sm">
                    오픈소스 라이선스
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login Modal */}
      {showAdminLogin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold">
                로그인
              </h3>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setShowAdminLogin(false);
                  setAdminId('');
                  setAdminPassword('');
                }}
              >
                ✕
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">사용자 ID</label>
                <Input
                  type="text"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  placeholder="사용자 ID를 입력하세요"
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">비밀번호</label>
                <Input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="비밀번호를 입력하세요"
                  className="w-full"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleAdminLogin();
                    }
                  }}
                />
              </div>
              
              <div className="flex space-x-2 pt-4">
                <Button 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleAdminLogin}
                >
                  로그인
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setShowAdminLogin(false);
                    setAdminId('');
                    setAdminPassword('');
                  }}
                >
                  취소
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
