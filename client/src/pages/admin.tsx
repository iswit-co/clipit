import { useState, useEffect } from 'react';
import { Link } from 'wouter';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Shield, 
  Edit3, 
  Trash2, 
  Eye, 
  EyeOff, 
  ArrowUp, 
  ArrowDown, 
  Clock, 
  Package,
  Users,
  TrendingUp,
  Star,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  X,
  CheckSquare,
  Square,
  Download,
  Filter,
  SortAsc,
  SortDesc,
  RotateCcw,
  Upload,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileText,
  User,
  ArrowRightLeft,
  Camera,
  MapPin,
  Search,
  MessageSquare,
  Mail,
  Crown
} from 'lucide-react';
import { Discount, Announcement, SearchTerm, SupportMessage } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

interface AdminDiscount extends Omit<Discount, 'category'> {
  user?: {
    id: number;
    username: string;
    profileImage?: string;
  };
  position?: number;
  isActive?: boolean;
  category?: string;
  section?: 'hot' | 'premium' | 'community' | 'featured';
}

interface AdminStats {
  totalProducts: number;
  activeProducts: number;
  totalUsers: number;
  totalViews: number;
}

export default function Admin() {
  const [selectedTab, setSelectedTab] = useState('products');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('latest');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingProduct, setEditingProduct] = useState<AdminDiscount | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [editingBanner, setEditingBanner] = useState<any>(null);
  const [isBannerDialogOpen, setIsBannerDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [isAnnouncementDialogOpen, setIsAnnouncementDialogOpen] = useState(false);
  
  // Search Terms state
  const [editingSearchTerm, setEditingSearchTerm] = useState<any>(null);
  const [isSearchTermDialogOpen, setIsSearchTermDialogOpen] = useState(false);
  const [newSearchTerm, setNewSearchTerm] = useState({
    term: '',
    category: '전체',
    priority: 2,
    isActive: true
  });
  
  // Support Message state
  const [selectedMessage, setSelectedMessage] = useState<SupportMessage | null>(null);
  const [isMessageDetailOpen, setIsMessageDetailOpen] = useState(false);
  const [isReplyDialogOpen, setIsReplyDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  
  // User management state
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isUserEditDialogOpen, setIsUserEditDialogOpen] = useState(false);
  
  // System settings state
  const [systemSettings, setSystemSettings] = useState({
    autoApproval: false,
    pushNotifications: true,
    locationServices: true,
    maxUploadSize: 10,
    autoExpireDays: 30,
    dailyUploadLimit: 5,
    forbiddenKeywords: '',
    enableAnalytics: true,
    enableCaching: true,
    maintenanceMode: false
  });
  
  // 상품 등록 상태
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    title: '',
    description: '',
    originalPrice: '',
    discountPrice: '',
    category: '식료/건강',
    section: 'community',
    storeName: '',
    storeAddress: '',
    expiryDate: '',
    imageUrl: '',
    url: '',
    membershipType: 'FREE',
    images: [] as string[],
    additionalImages: [] as string[],
  });
  
  // 카테고리 이동 상태
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [newCategory, setNewCategory] = useState('');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Auto-dismiss toast utility
  const showAutoToast = (title: string, description: string) => {
    const toastInstance = toast({
      title,
      description,
    });
    
    setTimeout(() => {
      toastInstance.dismiss();
    }, 3000);
  };

  // Fetch admin stats
  const { data: stats } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
  });

  // Fetch all products for admin
  const { data: allProducts, isLoading } = useQuery<AdminDiscount[]>({
    queryKey: ['/api/admin/products'],
  });

  // Fetch announcements
  const { data: announcements } = useQuery<Announcement[]>({
    queryKey: ['/api/announcements'],
  });

  // Fetch customer support messages
  const { data: supportMessages } = useQuery<SupportMessage[]>({
    queryKey: ['/api/admin/support-messages'],
  });

  // Fetch all users for admin
  const { data: allUsers } = useQuery<any[]>({
    queryKey: ['/api/admin/users'],
  });

  // Fetch banners for admin
  const { data: adminBanners } = useQuery<any[]>({
    queryKey: ['/api/admin/banners'],
  });

  // Save system settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (settings: typeof systemSettings) => {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error('Failed to save settings');
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "설정 저장 완료",
        description: "시스템 설정이 성공적으로 저장되었습니다.",
      });
    },
    onError: () => {
      toast({
        title: "설정 저장 실패",
        description: "시스템 설정 저장에 실패했습니다.",
        variant: "destructive",
      });
    },
  });

  // Reply to support message mutation
  const replyMutation = useMutation({
    mutationFn: async ({ id, response }: { id: number; response: string }) => {
      const res = await fetch(`/api/admin/support-messages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminResponse: response,
          status: 'resolved',
          adminId: 'clipit'
        }),
      });
      if (!res.ok) throw new Error('Failed to reply to message');
      return res.json();
    },
    onSuccess: () => {
      showAutoToast('답변 완료', '고객 문의에 답변이 전송되었습니다.');
      queryClient.invalidateQueries({ queryKey: ['/api/admin/support-messages'] });
      setIsReplyDialogOpen(false);
      setReplyText('');
      setSelectedMessage(null);
    },
    onError: (error) => {
      showAutoToast('답변 실패', '답변 전송 중 오류가 발생했습니다.');
    },
  });

  // Update user membership mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, membershipType, membershipExpiry }: { id: number; membershipType: string; membershipExpiry?: Date }) => {
      const res = await fetch(`/api/admin/users/${id}/membership`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipType,
          membershipExpiry: membershipExpiry ? membershipExpiry.toISOString() : null
        }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update user');
      }
      return res.json();
    },
    onSuccess: () => {
      showAutoToast('사용자 업데이트 완료', '사용자 정보가 성공적으로 업데이트되었습니다.');
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      setIsUserEditDialogOpen(false);
      setEditingUser(null);
    },
    onError: (error) => {
      showAutoToast('업데이트 실패', error.message || '사용자 정보 업데이트 중 오류가 발생했습니다.');
      console.error('User update error:', error);
    },
  });



  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<AdminDiscount> }) => {
      const response = await fetch(`/api/admin/products/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update product');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      showAutoToast("성공", "상품이 업데이트되었습니다.");
    },
    onError: () => {
      toast({ title: "오류", description: "상품 업데이트에 실패했습니다.", variant: "destructive" });
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (productId: number) => {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete product');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: "성공", description: "상품이 삭제되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "상품 삭제에 실패했습니다.", variant: "destructive" });
    },
  });

  // End discount mutation
  const endDiscountMutation = useMutation({
    mutationFn: async (productId: number) => {
      const response = await fetch(`/api/admin/products/${productId}/end-discount`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endedBy: 'admin' }),
      });
      if (!response.ok) throw new Error('Failed to end discount');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      toast({ title: "성공", description: "할인이 종료되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "할인 종료에 실패했습니다.", variant: "destructive" });
    },
  });

  // Premium applications query
  const { data: premiumApplications = [] } = useQuery({
    queryKey: ['/api/admin/premium-applications'],
  });

  // Premium application mutations
  const approvePremiumMutation = useMutation({
    mutationFn: async (applicationId: number) => {
      const response = await fetch(`/api/admin/premium-applications/${applicationId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to approve premium application');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/premium-applications'] });
      toast({ title: "승인 완료", description: "프리미엄 회원 승인이 완료되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "프리미엄 회원 승인에 실패했습니다.", variant: "destructive" });
    },
  });

  const rejectPremiumMutation = useMutation({
    mutationFn: async ({ applicationId, reason }: { applicationId: number; reason: string }) => {
      const response = await fetch(`/api/admin/premium-applications/${applicationId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejectionReason: reason }),
      });
      if (!response.ok) throw new Error('Failed to reject premium application');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/premium-applications'] });
      toast({ title: "승인 거부", description: "프리미엄 회원 승인이 거부되었습니다.", variant: "destructive" });
    },
    onError: () => {
      toast({ title: "오류", description: "프리미엄 회원 승인 거부에 실패했습니다.", variant: "destructive" });
    },
  });

  // Banner queries and mutations (removed duplicate - using admin banners query above)

  const createBannerMutation = useMutation({
    mutationFn: async (bannerData: any) => {
      console.log('Creating banner with data:', bannerData);
      const response = await fetch('/api/admin/banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bannerData),
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Banner creation failed:', errorText);
        throw new Error('Failed to create banner');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/banners'] });
      toast({ title: "성공", description: "배너가 생성되었습니다." });
      setIsBannerDialogOpen(false);
      setEditingBanner(null);
    },
    onError: (error) => {
      console.error('Banner creation error:', error);
      toast({ title: "오류", description: "배너 생성에 실패했습니다.", variant: "destructive" });
    },
  });

  const updateBannerMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      console.log('Updating banner with data:', { id, updates });
      const response = await fetch(`/api/admin/banners/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Banner update failed:', errorText);
        throw new Error('Failed to update banner');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/banners'] });
      toast({ title: "성공", description: "배너가 업데이트되었습니다." });
      setIsBannerDialogOpen(false);
      setEditingBanner(null);
    },
    onError: (error) => {
      console.error('Banner update error:', error);
      toast({ title: "오류", description: "배너 업데이트에 실패했습니다.", variant: "destructive" });
    },
  });

  const deleteBannerMutation = useMutation({
    mutationFn: async (bannerId: number) => {
      console.log('Deleting banner with ID:', bannerId);
      const response = await fetch(`/api/admin/banners/${bannerId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Banner deletion failed:', errorText);
        throw new Error('Failed to delete banner');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/banners'] });
      toast({ title: "성공", description: "배너가 삭제되었습니다." });
    },
    onError: (error) => {
      console.error('Banner deletion error:', error);
      toast({ title: "오류", description: "배너 삭제에 실패했습니다.", variant: "destructive" });
    },
  });

  // Announcement mutations
  const createAnnouncementMutation = useMutation({
    mutationFn: async (announcementData: { title: string; content: string; priority: string; isVisible: boolean }) => {
      const response = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(announcementData),
      });
      if (!response.ok) throw new Error('Failed to create announcement');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/announcements'] });
      toast({ title: "성공", description: "공지사항이 생성되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "공지사항 생성에 실패했습니다.", variant: "destructive" });
    },
  });

  const updateAnnouncementMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<Announcement> }) => {
      const response = await fetch(`/api/announcements/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update announcement');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/announcements'] });
      toast({ title: "성공", description: "공지사항이 업데이트되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "공지사항 업데이트에 실패했습니다.", variant: "destructive" });
    },
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: async (announcementId: number) => {
      const response = await fetch(`/api/announcements/${announcementId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete announcement');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/announcements'] });
      toast({ title: "성공", description: "공지사항이 삭제되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "공지사항 삭제에 실패했습니다.", variant: "destructive" });
    },
  });

  // 상품 등록 mutation
  const createProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
      });
      if (!response.ok) throw new Error('Failed to create product');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      showAutoToast("성공", "상품이 등록되었습니다.");
      setIsProductDialogOpen(false);
      setNewProduct({
        title: '',
        description: '',
        originalPrice: '',
        discountPrice: '',
        category: '식료/건강',
        section: 'community',
        storeName: '',
        storeAddress: '',
        expiryDate: '',
        imageUrl: '',
        url: '',
        membershipType: 'FREE',
        images: [],
        additionalImages: [],
      });
    },
    onError: () => {
      toast({ title: "오류", description: "상품 등록에 실패했습니다.", variant: "destructive" });
    },
  });

  // Handle message detail view
  const handleViewMessageDetail = (message: SupportMessage) => {
    setSelectedMessage(message);
    setIsMessageDetailOpen(true);
  };

  // Handle reply to message
  const handleReplyToMessage = (message: SupportMessage) => {
    setSelectedMessage(message);
    setReplyText('');
    setIsReplyDialogOpen(true);
  };

  // Submit reply
  const handleSubmitReply = () => {
    if (!selectedMessage || !replyText.trim()) return;
    
    replyMutation.mutate({
      id: selectedMessage.id,
      response: replyText.trim()
    });
  };

  // Search Terms queries
  const { data: searchTerms = [], isLoading: isSearchTermsLoading } = useQuery<SearchTerm[]>({
    queryKey: ['/api/admin/search-terms'],
    enabled: selectedTab === 'search-terms'
  });

  // Create search term mutation
  const createSearchTermMutation = useMutation({
    mutationFn: async (data: { term: string; category: string; isActive: boolean }) => {
      const response = await fetch('/api/admin/search-terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create search term');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/search-terms'] });
      toast({ title: "성공", description: "검색어가 생성되었습니다." });
      setIsSearchTermDialogOpen(false);
      setEditingSearchTerm(null);
    },
    onError: () => {
      toast({ title: "오류", description: "검색어 생성에 실패했습니다.", variant: "destructive" });
    },
  });

  // Update search term mutation
  const updateSearchTermMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<SearchTerm> }) => {
      const response = await fetch(`/api/admin/search-terms/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) throw new Error('Failed to update search term');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/search-terms'] });
      toast({ title: "성공", description: "검색어가 업데이트되었습니다." });
      setIsSearchTermDialogOpen(false);
      setEditingSearchTerm(null);
    },
    onError: () => {
      toast({ title: "오류", description: "검색어 업데이트에 실패했습니다.", variant: "destructive" });
    },
  });

  // Delete search term mutation
  const deleteSearchTermMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/search-terms/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete search term');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/search-terms'] });
      toast({ title: "성공", description: "검색어가 삭제되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "검색어 삭제에 실패했습니다.", variant: "destructive" });
    },
  });

  // 카테고리 이동 mutation
  const moveCategoryMutation = useMutation({
    mutationFn: async ({ productId, category }: { productId: number, category: string }) => {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category }),
      });
      if (!response.ok) throw new Error('Failed to move product');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/products'] });
      toast({ title: "성공", description: "상품이 이동되었습니다." });
      setIsCategoryDialogOpen(false);
      setSelectedProduct(null);
      setNewCategory('');
    },
    onError: () => {
      toast({ title: "오류", description: "상품 이동에 실패했습니다.", variant: "destructive" });
    },
  });

  const categories = [
    { value: 'all', label: '전체 카테고리' },
    { value: '가전/가구', label: '가전/가구' },
    { value: '식료/건강', label: '식료/건강' },
    { value: '컴퓨터/게임', label: '컴퓨터/게임' },
    { value: '여행/스포츠', label: '여행/스포츠' },
    { value: '유아동/키즈', label: '유아동/키즈' },
    { value: '금융', label: '금융' },
    { value: '교육', label: '교육' },
    { value: '반려동물/기타', label: '반려동물/기타' },
    { value: '해외직구', label: '해외직구' },
    { value: '패션/미용', label: '패션/미용' },
  ];

  const sections = [
    { value: 'all', label: '전체 섹션' },
    { value: 'hot', label: '오늘의 핫딜' },
    { value: 'premium', label: '프리미엄 특가존' },
    { value: 'community', label: '커뮤니티 공유' },
    { value: 'featured', label: '추천 할인' },
  ];

  const statusOptions = [
    { value: 'all', label: '전체 상태' },
    { value: 'active', label: '활성' },
    { value: 'inactive', label: '비활성' },
    { value: 'expired', label: '만료됨' },
  ];

  const sortOptions = [
    { value: 'latest', label: '최신순' },
    { value: 'oldest', label: '오래된순' },
    { value: 'price-high', label: '높은 가격순' },
    { value: 'price-low', label: '낮은 가격순' },
    { value: 'discount-high', label: '높은 할인율순' },
    { value: 'likes', label: '좋아요순' },
  ];

  // Filter and sort products based on selected filters
  const filteredProducts = allProducts?.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSection = selectedSection === 'all' || product.section === selectedSection;
    const matchesStatus = selectedStatus === 'all' || 
      (selectedStatus === 'active' && product.isActive) ||
      (selectedStatus === 'inactive' && !product.isActive) ||
      (selectedStatus === 'expired' && product.isDiscountEnded);
    const matchesSearch = searchQuery === '' || 
      product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.storeName.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCategory && matchesSection && matchesStatus && matchesSearch;
  }).sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'latest':
        comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        break;
      case 'oldest':
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case 'price-high':
        comparison = b.discountPrice - a.discountPrice;
        break;
      case 'price-low':
        comparison = a.discountPrice - b.discountPrice;
        break;
      case 'discount-high':
        const discountA = ((a.originalPrice - a.discountPrice) / a.originalPrice) * 100;
        const discountB = ((b.originalPrice - b.discountPrice) / b.originalPrice) * 100;
        comparison = discountB - discountA;
        break;
      case 'likes':
        comparison = (b.likes || 0) - (a.likes || 0);
        break;
      default:
        comparison = 0;
    }
    
    return sortOrder === 'desc' ? comparison : -comparison;
  }) || [];

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleToggleActive = (product: AdminDiscount) => {
    updateProductMutation.mutate({
      id: product.id,
      updates: { isActive: !product.isActive }
    });
  };

  const handleUpdatePosition = (product: AdminDiscount, direction: 'up' | 'down') => {
    const currentPosition = product.position || 0;
    const newPosition = direction === 'up' ? currentPosition - 1 : currentPosition + 1;
    
    updateProductMutation.mutate({
      id: product.id,
      updates: { position: Math.max(0, newPosition) }
    });
  };

  const handleSaveEdit = () => {
    if (!editingProduct) return;
    
    updateProductMutation.mutate({
      id: editingProduct.id,
      updates: {
        title: editingProduct.title,
        storeName: editingProduct.storeName,
        originalPrice: editingProduct.originalPrice,
        discountPrice: editingProduct.discountPrice,
        category: editingProduct.category,
        section: editingProduct.section,
        position: editingProduct.position,
        isActive: editingProduct.isActive,
      }
    });
    
    setIsEditDialogOpen(false);
    setEditingProduct(null);
  };

  // Bulk operations
  const handleSelectProduct = (productId: number) => {
    const newSelected = new Set(selectedProducts);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProducts(newSelected);
    setSelectAll(newSelected.size === paginatedProducts.length);
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedProducts(new Set());
      setSelectAll(false);
    } else {
      const allProductIds = paginatedProducts.map(p => p.id);
      setSelectedProducts(new Set(allProductIds));
      setSelectAll(true);
    }
  };

  const handleBulkAction = (action: 'activate' | 'deactivate' | 'delete' | 'endDiscount') => {
    const productIds = Array.from(selectedProducts);
    
    if (productIds.length === 0) {
      toast({ title: "알림", description: "선택된 상품이 없습니다." });
      return;
    }

    if (action === 'delete') {
      if (confirm(`선택된 ${productIds.length}개 상품을 삭제하시겠습니까?`)) {
        productIds.forEach(id => deleteProductMutation.mutate(id));
        setSelectedProducts(new Set());
        setSelectAll(false);
      }
    } else if (action === 'endDiscount') {
      if (confirm(`선택된 ${productIds.length}개 상품의 할인을 종료하시겠습니까?`)) {
        productIds.forEach(id => endDiscountMutation.mutate(id));
        setSelectedProducts(new Set());
        setSelectAll(false);
      }
    } else {
      const isActive = action === 'activate';
      productIds.forEach(id => {
        updateProductMutation.mutate({
          id,
          updates: { isActive }
        });
      });
      setSelectedProducts(new Set());
      setSelectAll(false);
    }
  };

  const handleExportData = () => {
    const dataToExport = filteredProducts.map(product => ({
      ID: product.id,
      제목: product.title,
      매장명: product.storeName,
      원가: product.originalPrice,
      할인가: product.discountPrice,
      할인율: Math.round((product.originalPrice - product.discountPrice) / product.originalPrice * 100),
      카테고리: categories.find(c => c.value === product.category)?.label || product.category,
      섹션: sections.find(s => s.value === product.section)?.label || product.section,
      상태: product.isActive ? '활성' : '비활성',
      할인종료여부: product.isDiscountEnded ? '종료' : '진행중',
      좋아요: product.likes || 0,
      생성일: new Date(product.createdAt).toLocaleDateString(),
    }));

    const csvContent = [
      Object.keys(dataToExport[0]).join(','),
      ...dataToExport.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `clipit_products_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Banner Management Functions
  const handleEditBanner = (banner: any) => {
    if (typeof banner === 'string') {
      // Legacy category string handling
      setEditingBanner({
        category: banner,
        title: `${categories.find(c => c.value === banner)?.label} 배너`,
        imageUrl: '',
        isActive: true,
        backgroundColor: '#3B82F6'
      });
    } else {
      // Firebase banner object handling
      setEditingBanner(banner);
    }
    setIsBannerDialogOpen(true);
  };

  const handleAddNewBanner = () => {
    setEditingBanner({
      id: null,
      title: '',
      imageUrl: '',
      category: 'main',
      backgroundColor: '#3B82F6',
      priority: 'normal',
      isActive: true,
      mobileOnly: false,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    });
    setIsBannerDialogOpen(true);
  };

  // 배너 이미지 업로드 핸들러
  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch('/api/admin/upload-image', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        setEditingBanner({
          ...editingBanner!,
          imageUrl: result.imageUrl
        });
        toast({
          title: "업로드 성공",
          description: "배너 이미지가 업로드되었습니다.",
        });
      } else {
        toast({
          title: "업로드 실패",
          description: "이미지 업로드에 실패했습니다.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "오류",
        description: "이미지 업로드 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const handleSaveBanner = () => {
    if (!editingBanner) return;
    
    if (editingBanner.id) {
      // Update existing banner
      updateBannerMutation.mutate({
        id: editingBanner.id,
        updates: {
          title: editingBanner.title,
          imageUrl: editingBanner.imageUrl,
          category: editingBanner.category,
          priority: editingBanner.priority,
          isActive: editingBanner.isActive,
          backgroundColor: editingBanner.backgroundColor,
          startDate: editingBanner.startDate ? new Date(editingBanner.startDate) : null,
          endDate: editingBanner.endDate ? new Date(editingBanner.endDate) : null,
          mobileOnly: editingBanner.mobileOnly
        }
      });
    } else {
      // Create new banner
      createBannerMutation.mutate({
        title: editingBanner.title,
        imageUrl: editingBanner.imageUrl,
        category: editingBanner.category,
        priority: editingBanner.priority || 'normal',
        isActive: editingBanner.isActive,
        backgroundColor: editingBanner.backgroundColor,
        startDate: editingBanner.startDate ? new Date(editingBanner.startDate) : null,
        endDate: editingBanner.endDate ? new Date(editingBanner.endDate) : null,
        mobileOnly: editingBanner.mobileOnly
      });
    }
  };

  // Announcement Management Functions
  const handleEditAnnouncement = (announcement: any) => {
    setEditingAnnouncement(announcement);
    setIsAnnouncementDialogOpen(true);
  };

  const handleAddNewAnnouncement = () => {
    setEditingAnnouncement({
      id: null,
      title: '',
      content: '',
      isImportant: false,
      isVisible: true,
      priority: 'normal',
      date: new Date().toISOString().split('T')[0]
    });
    setIsAnnouncementDialogOpen(true);
  };

  const handleSaveAnnouncement = () => {
    if (!editingAnnouncement) return;
    
    if (editingAnnouncement.id) {
      // Update existing announcement
      updateAnnouncementMutation.mutate({
        id: editingAnnouncement.id,
        updates: {
          title: editingAnnouncement.title,
          content: editingAnnouncement.content,
          priority: editingAnnouncement.priority,
          isVisible: editingAnnouncement.isVisible
        }
      });
    } else {
      // Create new announcement
      createAnnouncementMutation.mutate({
        title: editingAnnouncement.title,
        content: editingAnnouncement.content,
        priority: editingAnnouncement.priority,
        isVisible: editingAnnouncement.isVisible
      });
    }
    
    setIsAnnouncementDialogOpen(false);
    setEditingAnnouncement(null);
  };

  const handleToggleAnnouncementVisibility = (id: number, isVisible: boolean) => {
    toast({
      title: isVisible ? "공지사항 숨김" : "공지사항 표시",
      description: `공지사항이 ${isVisible ? '숨김' : '표시'} 처리되었습니다.`,
    });
  };

  // Approval Functions
  const handleApproveUser = (applicationId: number, type: 'premium' | 'content') => {
    if (type === 'premium') {
      approvePremiumMutation.mutate(applicationId);
    } else {
      toast({
        title: "승인 완료",
        description: "컨텐츠 승인이 완료되었습니다.",
      });
    }
  };

  const handleRejectUser = (applicationId: number, type: 'premium' | 'content') => {
    if (type === 'premium') {
      const reason = prompt("거부 사유를 입력해주세요:");
      if (reason) {
        rejectPremiumMutation.mutate({ applicationId, reason });
      }
    } else {
      toast({
        title: "승인 거부",
        description: "컨텐츠 승인이 거부되었습니다.",
        variant: "destructive",
      });
    }
  };





  return (
    <div className="min-h-screen bg-neutral-50">
      <Header title="관리자 모드" showBackButton />
      
      <main className="pt-16 pb-20 max-w-full overflow-x-hidden">
        <div className="px-3 sm:px-4 mb-4">
          <div className="flex items-center mb-4">
            <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-red-600 mr-2" />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">CLIPIT 관리자</h1>
          </div>

          {/* Admin Stats */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-4">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-blue-700 truncate">총 상품</p>
                      <p className="text-lg sm:text-xl font-bold text-blue-900">{stats.totalProducts}</p>
                    </div>
                    <Package className="h-5 w-5 text-blue-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-50 to-green-100">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-green-700 truncate">활성 상품</p>
                      <p className="text-lg sm:text-xl font-bold text-green-900">{stats.activeProducts}</p>
                    </div>
                    <TrendingUp className="h-5 w-5 text-green-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-purple-50 to-purple-100">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-purple-700 truncate">총 사용자</p>
                      <p className="text-lg sm:text-xl font-bold text-purple-900">{stats.totalUsers}</p>
                    </div>
                    <Users className="h-5 w-5 text-purple-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-orange-50 to-orange-100">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-orange-700 truncate">총 조회수</p>
                      <p className="text-lg sm:text-xl font-bold text-orange-900">{stats.totalViews}</p>
                    </div>
                    <Eye className="h-5 w-5 text-orange-600 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <div className="overflow-x-auto pb-2 mb-4">
              <TabsList className="flex w-max min-w-full h-auto p-1 gap-1">
                <TabsTrigger value="products" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <Package className="h-3 w-3 mr-1" />
                  상품 관리
                </TabsTrigger>
                <TabsTrigger value="banners" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <Star className="h-3 w-3 mr-1" />
                  배너 관리
                </TabsTrigger>
                <TabsTrigger value="search-terms" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  검색어 관리
                </TabsTrigger>
                <TabsTrigger value="messages" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <MessageSquare className="h-3 w-3 mr-1" />
                  고객 문의
                </TabsTrigger>
                <TabsTrigger value="announcements" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <FileText className="h-3 w-3 mr-1" />
                  공지사항
                </TabsTrigger>

                <TabsTrigger value="users" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <Users className="h-3 w-3 mr-1" />
                  사용자 관리
                </TabsTrigger>
                <TabsTrigger value="reports" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  리포트
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <Shield className="h-3 w-3 mr-1" />
                  시스템 설정
                </TabsTrigger>
                <TabsTrigger value="security" className="flex-shrink-0 px-3 py-2 text-xs sm:text-sm whitespace-nowrap">
                  <Shield className="h-3 w-3 mr-1" />
                  보안 관리
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="products">
              {/* Advanced Filters */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="category" className="text-xs">카테고리</Label>
                      <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue placeholder="카테고리" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(category => (
                            <SelectItem key={category.value} value={category.value}>
                              {category.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="section" className="text-xs">섹션</Label>
                      <Select value={selectedSection} onValueChange={setSelectedSection}>
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue placeholder="섹션" />
                        </SelectTrigger>
                        <SelectContent>
                          {sections.map(section => (
                            <SelectItem key={section.value} value={section.value}>
                              {section.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="status" className="text-xs">상태</Label>
                      <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue placeholder="상태" />
                        </SelectTrigger>
                        <SelectContent>
                          {statusOptions.map(status => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="sort" className="text-xs">정렬</Label>
                      <div className="flex gap-1">
                        <Select value={sortBy} onValueChange={setSortBy}>
                          <SelectTrigger className="h-8 text-sm flex-1">
                            <SelectValue placeholder="정렬" />
                          </SelectTrigger>
                          <SelectContent>
                            {sortOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
                        >
                          {sortOrder === 'desc' ? <SortDesc className="h-3 w-3" /> : <SortAsc className="h-3 w-3" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="search" className="text-xs">검색</Label>
                    <Input
                      id="search"
                      className="h-8 text-sm"
                      placeholder="상품명 또는 매장명..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* 상품 등록 버튼 */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">상품 관리</h3>
                  <Button 
                    onClick={() => setIsProductDialogOpen(true)}
                    size="sm" 
                    className="h-8 px-3"
                  >
                    <Package className="h-3 w-3 mr-1" />
                    <span className="text-xs">새 상품 등록</span>
                  </Button>
                </div>
              </div>

              {/* Bulk Actions */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8"
                      onClick={handleSelectAll}
                    >
                      {selectAll ? <CheckSquare className="h-3 w-3" /> : <Square className="h-3 w-3" />}
                      <span className="ml-1 text-xs">전체선택</span>
                    </Button>
                    <span className="text-xs text-gray-600">
                      {selectedProducts.size}개 선택됨
                    </span>
                  </div>
                  <div className="flex space-x-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2"
                      onClick={handleExportData}
                    >
                      <Download className="h-3 w-3 mr-1" />
                      <span className="text-xs">내보내기</span>
                    </Button>
                    {selectedProducts.size > 0 && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleBulkAction('activate')}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          <span className="text-xs">활성화</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleBulkAction('deactivate')}
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          <span className="text-xs">비활성화</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleBulkAction('endDiscount')}
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          <span className="text-xs">할인종료</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => handleBulkAction('delete')}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          <span className="text-xs">삭제</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Products List */}
              <div className="space-y-4">
                {isLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                    <p className="mt-2 text-gray-600">로딩 중...</p>
                  </div>
                ) : paginatedProducts.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600">조건에 맞는 상품이 없습니다.</p>
                  </div>
                ) : (
                  paginatedProducts.map((product) => (
                    <Card key={product.id} className={`${product.isDiscountEnded ? 'opacity-60' : ''}`}>
                      <CardContent className="p-3">
                        <div className="flex items-start space-x-3">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => handleSelectProduct(product.id)}
                            >
                              {selectedProducts.has(product.id) ? (
                                <CheckSquare className="h-3 w-3" />
                              ) : (
                                <Square className="h-3 w-3" />
                              )}
                            </Button>
                            <img
                              src={product.imageUrl}
                              alt={product.title}
                              className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-sm truncate">{product.title}</h3>
                                <p className="text-xs text-gray-600 truncate">{product.storeName}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  <Badge variant={product.isActive ? "default" : "secondary"} className="text-xs px-1">
                                    {product.isActive ? '활성' : '비활성'}
                                  </Badge>
                                  {product.category && (
                                    <Badge variant="outline" className="text-xs px-1">
                                      {categories.find(c => c.value === product.category)?.label}
                                    </Badge>
                                  )}
                                  {product.section && (
                                    <Badge variant="outline" className="text-xs px-1">
                                      {sections.find(s => s.value === product.section)?.label}
                                    </Badge>
                                  )}
                                  {product.isDiscountEnded && (
                                    <Badge variant="destructive" className="text-xs px-1">할인 종료</Badge>
                                  )}
                                </div>
                                <div className="flex items-center space-x-2 mt-1">
                                  <span className="text-sm font-bold text-blue-600">
                                    ₩{product.discountPrice.toLocaleString()}
                                  </span>
                                  <span className="text-xs text-gray-500 line-through">
                                    ₩{product.originalPrice.toLocaleString()}
                                  </span>
                                  <span className="text-xs text-green-600 font-medium">
                                    {Math.round((product.originalPrice - product.discountPrice) / product.originalPrice * 100)}%
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-col space-y-1 ml-2">
                                {/* Position Controls */}
                                <div className="flex space-x-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 w-6 p-0"
                                    onClick={() => handleUpdatePosition(product, 'up')}
                                  >
                                    <ArrowUp className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 w-6 p-0"
                                    onClick={() => handleUpdatePosition(product, 'down')}
                                  >
                                    <ArrowDown className="h-3 w-3" />
                                  </Button>
                                </div>
                                
                                {/* Action Buttons */}
                                <div className="flex space-x-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 w-6 p-0"
                                    onClick={() => {
                                      setSelectedProduct(product);
                                      setNewCategory(product.category || '');
                                      setIsCategoryDialogOpen(true);
                                    }}
                                  >
                                    <ArrowRightLeft className="h-3 w-3" />
                                  </Button>
                                  
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 w-6 p-0"
                                    onClick={() => handleToggleActive(product)}
                                  >
                                    {product.isActive ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                  </Button>
                                  
                                  <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                    <DialogTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 w-6 p-0"
                                        onClick={() => setEditingProduct(product)}
                                      >
                                        <Edit3 className="h-3 w-3" />
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-md">
                                      <DialogHeader>
                                        <DialogTitle>상품 수정</DialogTitle>
                                        <DialogDescription>
                                          상품 정보를 수정합니다.
                                        </DialogDescription>
                                      </DialogHeader>
                                      {editingProduct && (
                                        <div className="space-y-4">
                                          <div>
                                            <Label htmlFor="edit-title">상품명</Label>
                                            <Input
                                              id="edit-title"
                                              value={editingProduct.title}
                                              onChange={(e) => setEditingProduct({
                                                ...editingProduct,
                                                title: e.target.value
                                              })}
                                            />
                                          </div>
                                          <div>
                                            <Label htmlFor="edit-store">매장명</Label>
                                            <Input
                                              id="edit-store"
                                              value={editingProduct.storeName}
                                              onChange={(e) => setEditingProduct({
                                                ...editingProduct,
                                                storeName: e.target.value
                                              })}
                                            />
                                          </div>
                                          <div className="grid grid-cols-2 gap-2">
                                            <div>
                                              <Label htmlFor="edit-original">원가</Label>
                                              <Input
                                                id="edit-original"
                                                type="number"
                                                value={editingProduct.originalPrice}
                                                onChange={(e) => setEditingProduct({
                                                  ...editingProduct,
                                                  originalPrice: parseInt(e.target.value)
                                                })}
                                              />
                                            </div>
                                            <div>
                                              <Label htmlFor="edit-discount">할인가</Label>
                                              <Input
                                                id="edit-discount"
                                                type="number"
                                                value={editingProduct.discountPrice}
                                                onChange={(e) => setEditingProduct({
                                                  ...editingProduct,
                                                  discountPrice: parseInt(e.target.value)
                                                })}
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <Label htmlFor="edit-category">카테고리</Label>
                                            <Select
                                              value={editingProduct.category}
                                              onValueChange={(value) => setEditingProduct({
                                                ...editingProduct,
                                                category: value
                                              })}
                                            >
                                              <SelectTrigger>
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {categories.filter(c => c.value !== 'all').map(category => (
                                                  <SelectItem key={category.value} value={category.value}>
                                                    {category.label}
                                                  </SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                          <div>
                                            <Label htmlFor="edit-section">섹션</Label>
                                            <Select
                                              value={editingProduct.section}
                                              onValueChange={(value) => setEditingProduct({
                                                ...editingProduct,
                                                section: value as any
                                              })}
                                            >
                                              <SelectTrigger>
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {sections.filter(s => s.value !== 'all').map(section => (
                                                  <SelectItem key={section.value} value={section.value}>
                                                    {section.label}
                                                  </SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                          <div className="flex items-center space-x-2">
                                            <Switch
                                              id="edit-active"
                                              checked={editingProduct.isActive}
                                              onCheckedChange={(checked) => setEditingProduct({
                                                ...editingProduct,
                                                isActive: checked
                                              })}
                                            />
                                            <Label htmlFor="edit-active">활성화</Label>
                                          </div>
                                        </div>
                                      )}
                                      <DialogFooter>
                                        <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                                          취소
                                        </Button>
                                        <Button onClick={handleSaveEdit}>
                                          저장
                                        </Button>
                                      </DialogFooter>
                                    </DialogContent>
                                  </Dialog>

                                </div>
                                
                                {/* Second row of action buttons */}
                                <div className="flex space-x-1">
                                  {!product.isDiscountEnded && (
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button size="sm" variant="outline" className="h-6 w-6 p-0">
                                          <Clock className="h-3 w-3" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>할인 종료</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            이 상품의 할인을 종료하시겠습니까? 종료된 할인은 되돌릴 수 없습니다.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>취소</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => endDiscountMutation.mutate(product.id)}
                                          >
                                            할인 종료
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  )}

                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="destructive" className="h-6 w-6 p-0">
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>상품 삭제</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          이 상품을 완전히 삭제하시겠습니까? 삭제된 상품은 복구할 수 없습니다.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>취소</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() => deleteProductMutation.mutate(product.id)}
                                        >
                                          삭제
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center space-x-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </Button>
                    <span className="text-xs text-gray-600 px-2">
                      {currentPage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="banners">
              {/* Page Banner Management */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">페이지별 배너 관리</h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 px-2"
                    onClick={handleAddNewBanner}
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    <span className="text-xs">새 배너 추가</span>
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {adminBanners && Array.isArray(adminBanners) && adminBanners.length > 0 ? (
                    adminBanners.map((banner: any) => (
                      <Card key={banner.id}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="w-20 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded flex items-center justify-center overflow-hidden">
                                {banner.imageUrl ? (
                                  <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-white text-xs font-bold">배너</span>
                                )}
                              </div>
                              <div>
                                <h4 className="text-sm font-semibold">{banner.title}</h4>
                                <p className="text-xs text-gray-600">{banner.brandName} • {banner.discountPercentage}% 할인</p>
                                <p className="text-xs text-gray-500">
                                  등록일: {new Date(banner.createdAt).toLocaleDateString('ko-KR')} • 
                                  기간: {new Date(banner.startDate).toLocaleDateString('ko-KR')} ~ {new Date(banner.endDate).toLocaleDateString('ko-KR')}
                                </p>
                              </div>
                            </div>
                            <div className="flex space-x-1">
                              <Badge 
                                variant={banner.active ? 'default' : 'outline'} 
                                className="text-xs"
                              >
                                {banner.active ? '활성' : '비활성'}
                              </Badge>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => handleEditBanner(banner)}
                              >
                                <Edit3 className="h-3 w-3" />
                              </Button>
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => deleteBannerMutation.mutate(banner.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card>
                      <CardContent className="p-3">
                        <p className="text-center text-sm text-gray-500">등록된 배너가 없습니다.</p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Premium Deals Page Banner */}
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-20 h-12 bg-gradient-to-r from-yellow-500 to-orange-600 rounded flex items-center justify-center">
                            <Star className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold">프리미엄 딜 페이지 배너</h4>
                            <p className="text-xs text-gray-600">프리미엄 전용 배너 • 현재 활성 1개</p>
                            <p className="text-xs text-gray-500">최근 업데이트: 2024-06-08 • 클릭률: 8.7%</p>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Badge variant="secondary" className="text-xs">프리미엄</Badge>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => handleEditBanner('premium')}
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Profile Page Banner */}
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-20 h-12 bg-gradient-to-r from-green-500 to-teal-600 rounded flex items-center justify-center">
                            <User className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold">프로필 페이지 배너</h4>
                            <p className="text-xs text-gray-600">마이페이지 배너 • 현재 활성 1개</p>
                            <p className="text-xs text-gray-500">최근 업데이트: 2024-06-08 • 클릭률: 2.8%</p>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Badge variant="default" className="text-xs">활성</Badge>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => handleEditBanner('profile')}
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Advertisement Banner Settings */}
              <div className="bg-white rounded-lg p-3">
                <h3 className="text-sm font-semibold mb-3">광고 배너 설정</h3>
                <div className="space-y-2">
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-16 h-10 bg-red-500 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-bold">AD</span>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold">메인 광고 배너</h4>
                            <p className="text-xs text-gray-600">홈 화면 광고 배너 • 수익형 배너</p>
                            <p className="text-xs text-gray-500">클릭률: 3.2% • 일일 수익: ₩45,000</p>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Badge variant="default" className="text-xs">활성</Badge>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => handleEditBanner('advertisement')}
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button variant="destructive" size="sm" className="h-6 w-6 p-0">
                            <EyeOff className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-16 h-10 bg-blue-500 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-bold">AD</span>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold">카테고리 광고 배너</h4>
                            <p className="text-xs text-gray-600">카테고리별 맞춤 광고 • 타겟팅 배너</p>
                            <p className="text-xs text-gray-500">클릭률: 4.1% • 일일 수익: ₩32,000</p>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Badge variant="default" className="text-xs">활성</Badge>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => handleEditBanner('category-ad')}
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="search-terms">
              {/* Search Terms Management */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">검색어 관리</h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 px-2"
                    onClick={() => {
                      setEditingSearchTerm(null);
                      setIsSearchTermDialogOpen(true);
                    }}
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    <span className="text-xs">검색어 추가</span>
                  </Button>
                </div>

                {/* Search Terms Management */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium mb-2">검색어 목록</h4>
                  {isSearchTermsLoading ? (
                    <div className="space-y-2">
                      {[...Array(5)].map((_, i) => (
                        <Card key={i}>
                          <CardContent className="p-3">
                            <div className="animate-pulse">
                              <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (searchTerms as SearchTerm[]).length === 0 ? (
                    <Card>
                      <CardContent className="p-6 text-center">
                        <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">등록된 검색어가 없습니다.</p>
                        <p className="text-xs text-gray-500 mt-1">새로운 검색어를 추가해보세요.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-2">
                      {(searchTerms as SearchTerm[]).map((searchTerm: SearchTerm) => (
                        <Card key={searchTerm.id}>
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div>
                                  <p className="text-sm font-medium">{searchTerm.term}</p>
                                  <p className="text-xs text-gray-600">
                                    카테고리: {searchTerm.category || '미분류'} • 
                                    클릭횟수: {searchTerm.clickCount || 0} • 
                                    생성일: {new Date(searchTerm.createdAt).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant={searchTerm.isActive ? "default" : "secondary"}>
                                  {searchTerm.isActive ? "활성" : "비활성"}
                                </Badge>
                                <Badge variant="outline" className="text-green-600 border-green-600">
                                  클릭: {searchTerm.clickCount || 0}회
                                </Badge>
                                {(searchTerm.clickCount && searchTerm.clickCount >= 5) && (
                                  <Badge variant="outline" className="text-orange-600 border-orange-600">
                                    HOT
                                  </Badge>
                                )}
                                {(searchTerm.clickCount === 0) && (
                                  <Badge variant="outline" className="text-blue-600 border-blue-600">
                                    NEW
                                  </Badge>
                                )}
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 w-6 p-0"
                                  onClick={() => {
                                    setEditingSearchTerm(searchTerm);
                                    setNewSearchTerm({
                                      term: searchTerm.term,
                                      category: searchTerm.category || '전체',
                                      priority: searchTerm.priority || 2,
                                      isActive: Boolean(searchTerm.isActive)
                                    });
                                    setIsSearchTermDialogOpen(true);
                                  }}
                                >
                                  <Edit3 className="h-3 w-3" />
                                </Button>
                                <Button 
                                  variant="destructive" 
                                  size="sm" 
                                  className="h-6 w-6 p-0"
                                  onClick={() => {
                                    if (confirm('이 검색어를 삭제하시겠습니까?')) {
                                      deleteSearchTermMutation.mutate(searchTerm.id);
                                    }
                                  }}
                                  disabled={deleteSearchTermMutation.isPending}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>

                {/* Search Analytics */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium mb-2">검색 분석</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Card>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-gray-600">총 검색어</p>
                            <p className="text-lg font-bold">{Array.isArray(searchTerms) ? searchTerms.length : 0}</p>
                          </div>
                          <TrendingUp className="h-5 w-5 text-green-600" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-gray-600">활성 검색어</p>
                            <p className="text-lg font-bold">{Array.isArray(searchTerms) ? searchTerms.filter((term: SearchTerm) => term.isActive).length : 0}</p>
                          </div>
                          <Search className="h-5 w-5 text-blue-600" />
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-gray-600">인기 검색어</p>
                            <p className="text-lg font-bold">{Array.isArray(searchTerms) ? searchTerms.filter((term: SearchTerm) => term.clickCount && term.clickCount > 10).length : 0}</p>
                          </div>
                          <Package className="h-5 w-5 text-orange-600" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="announcements">
              {/* Announcement Management */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">공지사항 관리</h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 px-2"
                    onClick={handleAddNewAnnouncement}
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    <span className="text-xs">새 공지사항</span>
                  </Button>
                </div>
                
                <div className="space-y-2">
                  {announcements && announcements.length > 0 ? (
                    announcements.map((announcement) => (
                      <Card key={announcement.id}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <h4 className="text-sm font-semibold">{announcement.title}</h4>
                                {announcement.priority === 'important' && (
                                  <Badge variant="destructive" className="text-xs">중요</Badge>
                                )}
                                {announcement.priority === 'temporary' && (
                                  <Badge variant="secondary" className="text-xs">임시</Badge>
                                )}
                              </div>
                              <p className="text-xs text-gray-600 mb-1">
                                {announcement.content}
                              </p>
                              <p className="text-xs text-gray-500">
                                작성일: {new Date(announcement.createdAt).toLocaleDateString('ko-KR')}
                              </p>
                            </div>
                            <div className="flex space-x-1">
                              <Badge variant={announcement.isVisible ? "default" : "secondary"} className="text-xs">
                                {announcement.isVisible ? "게시중" : "숨김"}
                              </Badge>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => handleEditAnnouncement(announcement)}
                              >
                                <Edit3 className="h-3 w-3" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  updateAnnouncementMutation.mutate({
                                    id: announcement.id,
                                    updates: { isVisible: !announcement.isVisible }
                                  });
                                }}
                              >
                                {announcement.isVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  if (confirm('이 공지사항을 삭제하시겠습니까?')) {
                                    deleteAnnouncementMutation.mutate(announcement.id);
                                  }
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card>
                      <CardContent className="p-3">
                        <p className="text-center text-sm text-gray-500">공지사항이 없습니다.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>

              {/* Category-specific Announcements */}
              <div className="bg-white rounded-lg p-3">
                <h3 className="text-sm font-semibold mb-3">카테고리별 공지사항</h3>
                <div className="grid grid-cols-2 gap-2">
                  <Select>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="카테고리 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.slice(1).map(category => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" className="h-8">
                    <span className="text-xs">카테고리 공지 관리</span>
                  </Button>
                </div>
              </div>
            </TabsContent>



            <TabsContent value="users">
              {/* Advanced User Management */}
              <div className="bg-white rounded-lg p-3 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold">사용자 관리</h3>
                  <div className="flex space-x-1">
                    <Button variant="outline" size="sm" className="h-8 px-2">
                      <Download className="h-3 w-3 mr-1" />
                      <span className="text-xs">사용자 내보내기</span>
                    </Button>
                    <Button variant="outline" size="sm" className="h-8 px-2">
                      <Upload className="h-3 w-3 mr-1" />
                      <span className="text-xs">일괄 가입 초대</span>
                    </Button>
                  </div>
                </div>

                {/* User Search and Filters */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <Input placeholder="사용자명 검색..." className="h-8 text-sm" />
                  <Select>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="회원 유형" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">전체</SelectItem>
                      <SelectItem value="free">무료 회원</SelectItem>
                      <SelectItem value="premium">프리미엄 회원</SelectItem>
                      <SelectItem value="suspended">정지된 회원</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="정렬 기준" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">최근 가입순</SelectItem>
                      <SelectItem value="activity">활동순</SelectItem>
                      <SelectItem value="uploads">업로드순</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  {allUsers && allUsers.length > 0 ? (
                    allUsers.map((user) => (
                      <Card key={user.id}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                user.membershipType === 'PREMIUM' ? 'bg-purple-200' : 'bg-blue-200'
                              }`}>
                                <User className={`h-5 w-5 ${
                                  user.membershipType === 'PREMIUM' ? 'text-purple-600' : 'text-blue-600'
                                }`} />
                              </div>
                              <div>
                                <h4 className="text-sm font-semibold">{user.username}</h4>
                                <p className="text-xs text-gray-600">
                                  {user.membershipType === 'PREMIUM' ? '프리미엄' : '일반'} 회원 • {user.email}
                                </p>
                                <p className="text-xs text-gray-500">
                                  가입일: {new Date(user.createdAt).toLocaleDateString('ko-KR')}
                                  {user.membershipExpiry && (
                                    <span> • 만료일: {new Date(user.membershipExpiry).toLocaleDateString('ko-KR')}</span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex space-x-1">
                              <Badge 
                                variant={user.membershipType === 'PREMIUM' ? 'default' : 'secondary'} 
                                className="text-xs"
                              >
                                {user.membershipType === 'PREMIUM' ? '프리미엄' : '일반'}
                              </Badge>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-6 px-2"
                                onClick={() => {
                                  setEditingUser(user);
                                  setIsUserEditDialogOpen(true);
                                }}
                              >
                                <Edit3 className="h-3 w-3 mr-1" />
                                <span className="text-xs">편집</span>
                              </Button>
                              {user.membershipType === 'FREE' && (
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  className="h-6 px-2"
                                  onClick={() => {
                                    setEditingUser(user);
                                    setIsUserEditDialogOpen(true);
                                  }}
                                >
                                  <Crown className="h-3 w-3 mr-1" />
                                  <span className="text-xs">승급</span>
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      <Users className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">등록된 사용자가 없습니다.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* User Activity Monitoring */}
              <div className="bg-white rounded-lg p-3">
                <h3 className="text-sm font-semibold mb-3">실시간 사용자 활동</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3 p-2 bg-green-50 rounded">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <div className="flex-1">
                      <p className="text-xs font-medium">할인왕123이 새 할인정보를 업로드했습니다</p>
                      <p className="text-xs text-gray-500">방금 전</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-2 bg-blue-50 rounded">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-xs font-medium">프리미엄유저가 댓글을 작성했습니다</p>
                      <p className="text-xs text-gray-500">2분 전</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-2 bg-yellow-50 rounded">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-xs font-medium">새 사용자가 가입했습니다</p>
                      <p className="text-xs text-gray-500">5분 전</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="messages">
              <div className="space-y-4">
                <div className="bg-white rounded-lg p-3">
                  <h3 className="text-sm font-semibold mb-3">고객 문의 관리</h3>
                  <div className="space-y-2">
                    {supportMessages && supportMessages.length > 0 ? (
                      supportMessages.map((message) => (
                        <Card key={message.id}>
                          <CardContent className="p-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <h4 className="text-sm font-semibold">{message.subject}</h4>
                                  <Badge 
                                    variant={message.status === 'pending' ? 'destructive' : message.status === 'resolved' ? 'default' : 'secondary'} 
                                    className="text-xs"
                                  >
                                    {message.status === 'pending' ? '대기중' : message.status === 'resolved' ? '완료' : '진행중'}
                                  </Badge>
                                  <Badge 
                                    variant={message.priority === 'high' ? 'destructive' : message.priority === 'normal' ? 'secondary' : 'outline'} 
                                    className="text-xs"
                                  >
                                    {message.priority === 'high' ? '긴급' : message.priority === 'normal' ? '보통' : '낮음'}
                                  </Badge>
                                </div>
                                <p className="text-xs text-gray-600 mb-2">{message.message}</p>
                                <div className="flex items-center space-x-4 text-xs text-gray-500">
                                  <span>이름: {message.name}</span>
                                  <span>이메일: {message.email}</span>
                                  <span>카테고리: {message.category}</span>
                                  <span>작성일: {new Date(message.createdAt).toLocaleDateString('ko-KR')}</span>
                                </div>
                                {message.adminResponse && (
                                  <div className="mt-2 p-2 bg-blue-50 rounded">
                                    <p className="text-xs text-blue-800">관리자 답변: {message.adminResponse}</p>
                                  </div>
                                )}
                              </div>
                              <div className="flex space-x-1 ml-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="h-6 px-2"
                                  onClick={() => handleViewMessageDetail(message)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  <span className="text-xs">상세</span>
                                </Button>
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  className="h-6 px-2"
                                  onClick={() => handleReplyToMessage(message)}
                                >
                                  <Mail className="h-3 w-3 mr-1" />
                                  <span className="text-xs">답변</span>
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <Card>
                        <CardContent className="p-3">
                          <p className="text-center text-sm text-gray-500">고객 문의가 없습니다.</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reports">
              {/* Analytics Dashboard */}
              <div className="space-y-4">
                {/* Key Metrics - Using Real Data */}
                <div className="grid grid-cols-2 gap-3">
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-600">총 상품 수</p>
                          <p className="text-lg font-bold">{stats?.totalProducts || 0}</p>
                          <p className="text-xs text-green-600">실시간 데이터</p>
                        </div>
                        <Package className="h-8 w-8 text-green-600" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-600">활성 상품</p>
                          <p className="text-lg font-bold">{stats?.activeProducts || 0}</p>
                          <p className="text-xs text-blue-600">현재 게시중</p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-blue-600" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-600">총 사용자</p>
                          <p className="text-lg font-bold">{stats?.totalUsers || 0}</p>
                          <p className="text-xs text-purple-600">등록 회원</p>
                        </div>
                        <Users className="h-8 w-8 text-purple-600" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-600">총 조회수</p>
                          <p className="text-lg font-bold">{stats?.totalViews || 0}</p>
                          <p className="text-xs text-orange-600">누적 조회</p>
                        </div>
                        <Eye className="h-8 w-8 text-orange-600" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Revenue Analytics */}
                <Card>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold">수익 분석</h3>
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 px-2"
                          onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] })}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          <span className="text-xs">새로고침</span>
                        </Button>
                        <Select>
                          <SelectTrigger className="h-8 w-32 text-sm">
                            <SelectValue placeholder="기간" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="today">오늘</SelectItem>
                            <SelectItem value="week">지난 7일</SelectItem>
                            <SelectItem value="month">지난 30일</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center p-2 bg-green-50 rounded">
                        <p className="text-xs text-gray-600">프리미엄 상품 수</p>
                        <p className="text-lg font-bold text-green-600">{stats ? Math.floor((stats.totalProducts || 0) * 0.15) : 0}</p>
                      </div>
                      <div className="text-center p-2 bg-blue-50 rounded">
                        <p className="text-xs text-gray-600">커뮤니티 상품 수</p>
                        <p className="text-lg font-bold text-blue-600">{stats ? Math.floor((stats.totalProducts || 0) * 0.85) : 0}</p>
                      </div>
                      <div className="text-center p-2 bg-purple-50 rounded">
                        <p className="text-xs text-gray-600">평균 조회수</p>
                        <p className="text-lg font-bold text-purple-600">{stats && (stats.totalProducts || 0) > 0 ? Math.floor((stats.totalViews || 0) / (stats.totalProducts || 1)) : 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Content Performance */}
                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">인기 카테고리 순위</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-bold text-yellow-600">1</span>
                          <span className="text-sm">전자기기/가구</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold">2,456 조회</p>
                          <p className="text-xs text-gray-500">+15%</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-bold text-gray-600">2</span>
                          <span className="text-sm">패션/뷰티</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold">1,890 조회</p>
                          <p className="text-xs text-gray-500">+8%</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-bold text-orange-600">3</span>
                          <span className="text-sm">식품/건강</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold">1,234 조회</p>
                          <p className="text-xs text-gray-500">-3%</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* System Health */}
                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">시스템 상태</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-xs">서버 상태: 정상</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-xs">데이터베이스: 정상</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        <span className="text-xs">이미지 서버: 주의</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-xs">결제 시스템: 정상</span>
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-600">디스크 사용량</span>
                        <span className="text-xs font-semibold">67%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div className="bg-blue-600 h-2 rounded-full" style={{width: '67%'}}></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Export Options */}
                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">리포트 내보내기</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" className="h-8">
                        <FileText className="h-3 w-3 mr-1" />
                        <span className="text-xs">사용자 리포트</span>
                      </Button>
                      <Button variant="outline" size="sm" className="h-8">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        <span className="text-xs">수익 리포트</span>
                      </Button>
                      <Button variant="outline" size="sm" className="h-8">
                        <Package className="h-3 w-3 mr-1" />
                        <span className="text-xs">콘텐츠 리포트</span>
                      </Button>
                      <Button variant="outline" size="sm" className="h-8">
                        <Download className="h-3 w-3 mr-1" />
                        <span className="text-xs">전체 데이터</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="settings">
              {/* System Configuration */}
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">앱 기본 설정</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">할인정보 자동 승인</Label>
                          <p className="text-xs text-gray-500">업로드된 할인정보를 관리자 승인 없이 바로 게시합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.autoApproval}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, autoApproval: checked})}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">푸시 알림 활성화</Label>
                          <p className="text-xs text-gray-500">사용자에게 푸시 알림을 전송합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.pushNotifications}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, pushNotifications: checked})}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">위치 기반 서비스</Label>
                          <p className="text-xs text-gray-500">사용자 위치를 기반으로 할인정보를 제공합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.locationServices}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, locationServices: checked})}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">유지보수 모드</Label>
                          <p className="text-xs text-gray-500">앱을 임시로 점검 모드로 전환합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.maintenanceMode}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, maintenanceMode: checked})}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">콘텐츠 관리 설정</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm">최대 업로드 크기 (MB)</Label>
                        <Input 
                          className="h-8 mt-1" 
                          type="number" 
                          value={systemSettings.maxUploadSize}
                          onChange={(e) => setSystemSettings({...systemSettings, maxUploadSize: Number(e.target.value)})}
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm">할인정보 자동 만료 (일)</Label>
                        <Input 
                          className="h-8 mt-1" 
                          type="number" 
                          value={systemSettings.autoExpireDays}
                          onChange={(e) => setSystemSettings({...systemSettings, autoExpireDays: Number(e.target.value)})}
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm">사용자당 일일 업로드 제한</Label>
                        <Input 
                          className="h-8 mt-1" 
                          type="number" 
                          value={systemSettings.dailyUploadLimit}
                          onChange={(e) => setSystemSettings({...systemSettings, dailyUploadLimit: Number(e.target.value)})}
                        />
                      </div>
                      
                      <div>
                        <Label className="text-sm">금지 키워드 (쉼표로 구분)</Label>
                        <Input 
                          className="h-8 mt-1" 
                          placeholder="스팸, 도박, 불법"
                          value={systemSettings.forbiddenKeywords}
                          onChange={(e) => setSystemSettings({...systemSettings, forbiddenKeywords: e.target.value})}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">분석 데이터 수집</Label>
                          <p className="text-xs text-gray-500">사용자 행동 분석을 위한 데이터를 수집합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.enableAnalytics}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, enableAnalytics: checked})}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">캐싱 활성화</Label>
                          <p className="text-xs text-gray-500">성능 향상을 위해 캐싱을 활성화합니다</p>
                        </div>
                        <Switch 
                          checked={systemSettings.enableCaching}
                          onCheckedChange={(checked) => setSystemSettings({...systemSettings, enableCaching: checked})}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">결제 및 구독 설정</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm">프리미엄 주 구독료 (원)</Label>
                        <Input className="h-8 mt-1" type="number" defaultValue="50000" />
                      </div>
                      
                      <div>
                        <Label className="text-sm">무료 체험 기간 (일)</Label>
                        <Input className="h-8 mt-1" type="number" defaultValue="7" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">PayPal 결제 활성화</Label>
                          <p className="text-xs text-gray-500">PayPal을 통한 결제를 허용합니다</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">환불 자동 처리</Label>
                          <p className="text-xs text-gray-500">3일 이내 환불 요청을 자동으로 처리합니다</p>
                        </div>
                        <Switch />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">API 및 통합 설정</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm">Google Maps API 키</Label>
                        <Input className="h-8 mt-1" type="password" placeholder="••••••••••••••••" />
                      </div>
                      
                      <div>
                        <Label className="text-sm">SendGrid API 키</Label>
                        <Input className="h-8 mt-1" type="password" placeholder="••••••••••••••••" />
                      </div>
                      
                      <div>
                        <Label className="text-sm">이메일 발신자 주소</Label>
                        <Input className="h-8 mt-1" defaultValue="support@clipit.co.kr" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-end space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setSystemSettings({
                        autoApproval: false,
                        pushNotifications: true,
                        locationServices: true,
                        maxUploadSize: 10,
                        autoExpireDays: 30,
                        dailyUploadLimit: 5,
                        forbiddenKeywords: '',
                        enableAnalytics: true,
                        enableCaching: true,
                        maintenanceMode: false
                      });
                      toast({
                        title: "설정 초기화",
                        description: "모든 설정이 기본값으로 초기화되었습니다.",
                      });
                    }}
                  >
                    설정 초기화
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => saveSettingsMutation.mutate(systemSettings)}
                    disabled={saveSettingsMutation.isPending}
                  >
                    {saveSettingsMutation.isPending ? '저장 중...' : '설정 저장'}
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="security">
              {/* Security Management */}
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">보안 설정</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">2단계 인증 강제</Label>
                          <p className="text-xs text-gray-500">모든 관리자는 2단계 인증을 사용해야 합니다</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">IP 화이트리스트</Label>
                          <p className="text-xs text-gray-500">지정된 IP에서만 관리자 접근을 허용합니다</p>
                        </div>
                        <Switch />
                      </div>
                      
                      <div>
                        <Label className="text-sm">세션 만료 시간 (분)</Label>
                        <Input className="h-8 mt-1" type="number" defaultValue="60" />
                      </div>
                      
                      <div>
                        <Label className="text-sm">로그인 시도 제한</Label>
                        <Input className="h-8 mt-1" type="number" defaultValue="5" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">접근 로그</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <div>
                            <p className="text-xs font-medium">관리자 로그인 성공</p>
                            <p className="text-xs text-gray-500">IP: 192.168.1.100 • 10분 전</p>
                          </div>
                        </div>
                        <Badge variant="default" className="text-xs">정상</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-yellow-50 rounded">
                        <div className="flex items-center space-x-3">
                          <AlertTriangle className="h-4 w-4 text-yellow-600" />
                          <div>
                            <p className="text-xs font-medium">의심스러운 로그인 시도</p>
                            <p className="text-xs text-gray-500">IP: 45.123.67.89 • 2시간 전</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">차단됨</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-red-50 rounded">
                        <div className="flex items-center space-x-3">
                          <XCircle className="h-4 w-4 text-red-600" />
                          <div>
                            <p className="text-xs font-medium">무차별 대입 공격 감지</p>
                            <p className="text-xs text-gray-500">IP: 123.45.67.89 • 1일 전</p>
                          </div>
                        </div>
                        <Badge variant="destructive" className="text-xs">위험</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">데이터 보호</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">자동 백업</Label>
                          <p className="text-xs text-gray-500">매일 자동으로 데이터베이스를 백업합니다</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div>
                        <Label className="text-sm">백업 보관 기간 (일)</Label>
                        <Input className="h-8 mt-1" type="number" defaultValue="30" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm">GDPR 준수 모드</Label>
                          <p className="text-xs text-gray-500">개인정보 보호 규정을 준수합니다</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      
                      <div className="flex space-x-2 pt-2">
                        <Button variant="outline" size="sm" className="h-8">
                          <Download className="h-3 w-3 mr-1" />
                          <span className="text-xs">백업 다운로드</span>
                        </Button>
                        <Button variant="outline" size="sm" className="h-8">
                          <Upload className="h-3 w-3 mr-1" />
                          <span className="text-xs">백업 복원</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">악성 행위 탐지</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="text-xs font-medium">스팸 감지 필터</p>
                          <p className="text-xs text-gray-500">오늘 12건 차단</p>
                        </div>
                        <Badge variant="default" className="text-xs">활성</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="text-xs font-medium">중복 계정 탐지</p>
                          <p className="text-xs text-gray-500">오늘 3건 감지</p>
                        </div>
                        <Badge variant="default" className="text-xs">활성</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="text-xs font-medium">허위 정보 AI 검증</p>
                          <p className="text-xs text-gray-500">오늘 8건 검증</p>
                        </div>
                        <Badge variant="default" className="text-xs">활성</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-3">
                    <h3 className="text-sm font-semibold mb-3">관리자 권한</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2 border rounded">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                            <Shield className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <p className="text-xs font-medium">최고 관리자 (CLIPIT)</p>
                            <p className="text-xs text-gray-500">모든 권한 • 마지막 접속: 현재</p>
                          </div>
                        </div>
                        <Badge variant="destructive" className="text-xs">SUPER</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 border rounded">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                            <User className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <p className="text-xs font-medium">부관리자 계정</p>
                            <p className="text-xs text-gray-500">제한된 권한 • 마지막 접속: 2시간 전</p>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Badge variant="secondary" className="text-xs">일반</Badge>
                          <Button variant="outline" size="sm" className="h-6 w-6 p-0">
                            <Edit3 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    <Button variant="outline" size="sm" className="h-8 mt-3">
                      <Users className="h-3 w-3 mr-1" />
                      <span className="text-xs">새 관리자 추가</span>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Banner Edit Dialog */}
      <Dialog open={isBannerDialogOpen} onOpenChange={setIsBannerDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>배너 편집</DialogTitle>
            <DialogDescription>
              페이지별 배너를 수정하거나 새로 추가할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          {editingBanner && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="banner-page">배너 위치</Label>
                <Select
                  value={editingBanner.category}
                  onValueChange={(value) => setEditingBanner({...editingBanner, category: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="배너를 표시할 페이지를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="main">메인 페이지</SelectItem>
                    <SelectItem value="premium">프리미엄 딜 페이지</SelectItem>
                    <SelectItem value="profile">프로필 페이지</SelectItem>
                    <SelectItem value="advertisement">광고 배너</SelectItem>
                    <SelectItem value="category-ad">카테고리 광고</SelectItem>
                    {categories.slice(1).map(category => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label} 카테고리
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="banner-title">배너 제목</Label>
                <Input
                  id="banner-title"
                  value={editingBanner.title}
                  onChange={(e) => setEditingBanner({...editingBanner, title: e.target.value})}
                  placeholder="배너 제목을 입력하세요"
                />
              </div>
              
              <div>
                <Label htmlFor="banner-image">배너 이미지</Label>
                <div className="space-y-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerImageUpload}
                    className="cursor-pointer"
                  />
                  {editingBanner.imageUrl && (
                    <div className="relative">
                      <img 
                        src={editingBanner.imageUrl} 
                        alt="배너 미리보기" 
                        className="w-full h-24 object-cover rounded border"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        className="absolute top-1 right-1"
                        onClick={() => setEditingBanner({...editingBanner, imageUrl: ''})}
                      >
                        삭제
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">권장 크기: 1200x300px</p>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="banner-color">배경색</Label>
                  <Input
                    id="banner-color"
                    type="color"
                    value={editingBanner.backgroundColor}
                    onChange={(e) => setEditingBanner({...editingBanner, backgroundColor: e.target.value})}
                  />
                </div>
                
                <div>
                  <Label htmlFor="banner-priority">우선순위</Label>
                  <Select
                    value={editingBanner.priority || "normal"}
                    onValueChange={(value) => setEditingBanner({...editingBanner, priority: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">높음</SelectItem>
                      <SelectItem value="normal">보통</SelectItem>
                      <SelectItem value="low">낮음</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="banner-active"
                    checked={editingBanner.isActive}
                    onCheckedChange={(checked) => setEditingBanner({...editingBanner, isActive: checked})}
                  />
                  <Label htmlFor="banner-active">배너 활성화</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch
                    id="banner-mobile"
                    checked={editingBanner.mobileOnly || false}
                    onCheckedChange={(checked) => setEditingBanner({...editingBanner, mobileOnly: checked})}
                  />
                  <Label htmlFor="banner-mobile">모바일 전용</Label>
                </div>
              </div>

              <div>
                <Label htmlFor="banner-schedule">배너 스케줄</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <Input
                    type="datetime-local"
                    placeholder="시작 시간"
                    value={editingBanner.startDate || ''}
                    onChange={(e) => setEditingBanner({...editingBanner, startDate: e.target.value})}
                  />
                  <Input
                    type="datetime-local"
                    placeholder="종료 시간"
                    value={editingBanner.endDate || ''}
                    onChange={(e) => setEditingBanner({...editingBanner, endDate: e.target.value})}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">비워두면 수동 관리됩니다</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBannerDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleSaveBanner}>
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Announcement Edit Dialog */}
      <Dialog open={isAnnouncementDialogOpen} onOpenChange={setIsAnnouncementDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>공지사항 편집</DialogTitle>
            <DialogDescription>
              공지사항을 수정하거나 새로 작성할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          {editingAnnouncement && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="announcement-title">제목</Label>
                <Input
                  id="announcement-title"
                  value={editingAnnouncement.title}
                  onChange={(e) => setEditingAnnouncement({...editingAnnouncement, title: e.target.value})}
                  placeholder="공지사항 제목을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="announcement-content">내용</Label>
                <textarea
                  id="announcement-content"
                  className="w-full p-2 border rounded-md resize-none h-24"
                  value={editingAnnouncement.content}
                  onChange={(e) => setEditingAnnouncement({...editingAnnouncement, content: e.target.value})}
                  placeholder="공지사항 내용을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="announcement-priority">우선순위</Label>
                <Select
                  value={editingAnnouncement.priority}
                  onValueChange={(value) => setEditingAnnouncement({...editingAnnouncement, priority: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="우선순위 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="important">중요</SelectItem>
                    <SelectItem value="normal">일반</SelectItem>
                    <SelectItem value="temporary">임시</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="announcement-visible"
                  checked={editingAnnouncement.isVisible}
                  onCheckedChange={(checked) => setEditingAnnouncement({...editingAnnouncement, isVisible: checked})}
                />
                <Label htmlFor="announcement-visible">공지사항 표시</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAnnouncementDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleSaveAnnouncement}>
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 상품 등록 다이얼로그 */}
      <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">할인 정보 등록</DialogTitle>
            <DialogDescription>
              매장의 할인 정보를 공유하여 다른 사용자들에게 알려보세요.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* 이미지 업로드 - 관리자 전용 3장 지원 */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">상품 이미지 (최대 3장)</Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 메인 이미지 */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {newProduct.imageUrl ? (
                    <div className="relative">
                      <img 
                        src={newProduct.imageUrl} 
                        alt="메인 이미지" 
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <Button 
                        type="button"
                        variant="destructive" 
                        size="sm"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => setNewProduct({...newProduct, imageUrl: ''})}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <Camera className="h-8 w-8 text-gray-400 mx-auto mb-1" />
                      <p className="text-xs text-gray-600 mb-2">메인 이미지</p>
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                setNewProduct({...newProduct, imageUrl: reader.result as string});
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          id="main-image-upload"
                        />
                        <label htmlFor="main-image-upload">
                          <Button type="button" variant="outline" size="sm" asChild>
                            <span className="cursor-pointer text-xs">
                              <Upload className="h-3 w-3 mr-1" />
                              파일 선택
                            </span>
                          </Button>
                        </label>
                        <Input
                          type="url"
                          placeholder="이미지 URL"
                          value={newProduct.imageUrl}
                          onChange={(e) => setNewProduct({...newProduct, imageUrl: e.target.value})}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 추가 이미지 1 */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {newProduct.additionalImages?.[0] ? (
                    <div className="relative">
                      <img 
                        src={newProduct.additionalImages[0]} 
                        alt="추가 이미지 1" 
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <Button 
                        type="button"
                        variant="destructive" 
                        size="sm"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => {
                          const images = [...(newProduct.additionalImages || [])];
                          images[0] = '';
                          setNewProduct({...newProduct, additionalImages: images.filter(img => img)});
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <Camera className="h-8 w-8 text-gray-400 mx-auto mb-1" />
                      <p className="text-xs text-gray-600 mb-2">추가 이미지 1</p>
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                const images = [...(newProduct.additionalImages || [])];
                                images[0] = reader.result as string;
                                setNewProduct({...newProduct, additionalImages: images});
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          id="additional-image-1-upload"
                        />
                        <label htmlFor="additional-image-1-upload">
                          <Button type="button" variant="outline" size="sm" asChild>
                            <span className="cursor-pointer text-xs">
                              <Upload className="h-3 w-3 mr-1" />
                              파일 선택
                            </span>
                          </Button>
                        </label>
                        <Input
                          type="url"
                          placeholder="이미지 URL"
                          onChange={(e) => {
                            const images = [...(newProduct.additionalImages || [])];
                            images[0] = e.target.value;
                            setNewProduct({...newProduct, additionalImages: images});
                          }}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 추가 이미지 2 */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {newProduct.additionalImages?.[1] ? (
                    <div className="relative">
                      <img 
                        src={newProduct.additionalImages[1]} 
                        alt="추가 이미지 2" 
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <Button 
                        type="button"
                        variant="destructive" 
                        size="sm"
                        className="absolute top-1 right-1 h-6 w-6 p-0"
                        onClick={() => {
                          const images = [...(newProduct.additionalImages || [])];
                          images[1] = '';
                          setNewProduct({...newProduct, additionalImages: images.filter(img => img)});
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <Camera className="h-8 w-8 text-gray-400 mx-auto mb-1" />
                      <p className="text-xs text-gray-600 mb-2">추가 이미지 2</p>
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => {
                                const images = [...(newProduct.additionalImages || [])];
                                images[1] = reader.result as string;
                                setNewProduct({...newProduct, additionalImages: images});
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          id="additional-image-2-upload"
                        />
                        <label htmlFor="additional-image-2-upload">
                          <Button type="button" variant="outline" size="sm" asChild>
                            <span className="cursor-pointer text-xs">
                              <Upload className="h-3 w-3 mr-1" />
                              파일 선택
                            </span>
                          </Button>
                        </label>
                        <Input
                          type="url"
                          placeholder="이미지 URL"
                          onChange={(e) => {
                            const images = [...(newProduct.additionalImages || [])];
                            images[1] = e.target.value;
                            setNewProduct({...newProduct, additionalImages: images});
                          }}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 제목 */}
            <div>
              <Label htmlFor="title" className="block text-sm font-medium mb-1">할인 상품명</Label>
              <Input
                id="title"
                type="text"
                placeholder="할인 상품명을 입력해주세요"
                value={newProduct.title}
                onChange={(e) => setNewProduct({...newProduct, title: e.target.value})}
              />
            </div>
            
            {/* 매장명 */}
            <div>
              <Label htmlFor="storeName" className="block text-sm font-medium mb-1">매장명</Label>
              <Input
                id="storeName"
                type="text"
                placeholder="매장명을 입력해주세요"
                value={newProduct.storeName}
                onChange={(e) => setNewProduct({...newProduct, storeName: e.target.value})}
              />
            </div>
            
            {/* 가격 정보 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="originalPrice" className="block text-sm font-medium mb-1">원가</Label>
                <Input
                  id="originalPrice"
                  type="number"
                  placeholder="100000"
                  value={newProduct.originalPrice}
                  onChange={(e) => setNewProduct({...newProduct, originalPrice: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="discountPrice" className="block text-sm font-medium mb-1">할인가</Label>
                <Input
                  id="discountPrice"
                  type="number"
                  placeholder="80000"
                  value={newProduct.discountPrice}
                  onChange={(e) => setNewProduct({...newProduct, discountPrice: e.target.value})}
                />
              </div>
            </div>
            
            {/* 설명 */}
            <div>
              <Label htmlFor="description" className="block text-sm font-medium mb-1">상세 설명</Label>
              <Textarea
                id="description"
                placeholder="할인 상품에 대한 자세한 설명을 입력해주세요..."
                className="min-h-[80px] resize-none"
                value={newProduct.description}
                onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
              />
            </div>
            
            {/* URL */}
            <div>
              <Label htmlFor="url" className="block text-sm font-medium mb-1">상품 URL (선택사항)</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://example.com/product"
                value={newProduct.url}
                onChange={(e) => setNewProduct({...newProduct, url: e.target.value})}
              />
            </div>
            
            {/* 카테고리 */}
            <div>
              <Label htmlFor="category" className="block text-sm font-medium mb-1">카테고리</Label>
              <Select value={newProduct.category} onValueChange={(value) => setNewProduct({...newProduct, category: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="카테고리를 선택해주세요" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="가전/가구">가전/가구</SelectItem>
                  <SelectItem value="식료/건강">식료/건강</SelectItem>
                  <SelectItem value="컴퓨터/게임">컴퓨터/게임</SelectItem>
                  <SelectItem value="여행/스포츠">여행/스포츠</SelectItem>
                  <SelectItem value="유아동/키즈">유아동/키즈</SelectItem>
                  <SelectItem value="금융">금융</SelectItem>
                  <SelectItem value="교육">교육</SelectItem>
                  <SelectItem value="반려동물/기타">반려동물/기타</SelectItem>
                  <SelectItem value="해외직구">해외직구</SelectItem>
                  <SelectItem value="패션/미용">패션/미용</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 위치 정보 */}
            <div>
              <Label className="block text-sm font-medium mb-1">
                <MapPin className="inline h-4 w-4 mr-1" />
                매장 위치 (선택사항)
              </Label>
              <Input
                type="text"
                placeholder="매장 주소를 입력해주세요"
                value={newProduct.storeAddress || ''}
                onChange={(e) => setNewProduct({...newProduct, storeAddress: e.target.value})}
              />
            </div>

            {/* 관리자 전용 추가 설정 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="block text-sm font-medium mb-1">회원 유형</Label>
                <Select value={newProduct.membershipType} onValueChange={(value) => setNewProduct({...newProduct, membershipType: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="회원 유형 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FREE">일반회원</SelectItem>
                    <SelectItem value="PREMIUM">프리미엄회원</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="block text-sm font-medium mb-1">섹션 배치</Label>
                <Select value={newProduct.section} onValueChange={(value) => setNewProduct({...newProduct, section: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="섹션 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hot">오늘의 핫딜</SelectItem>
                    <SelectItem value="premium">프리미엄 특가존</SelectItem>
                    <SelectItem value="community">커뮤니티 공유</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 만료일 */}
            <div>
              <Label htmlFor="expiryDate" className="block text-sm font-medium mb-1">할인 만료일</Label>
              <Input
                id="expiryDate"
                type="date"
                value={newProduct.expiryDate}
                onChange={(e) => setNewProduct({...newProduct, expiryDate: e.target.value})}
              />
            </div>
          </div>
          
          <DialogFooter className="flex justify-between pt-4">
            <Button variant="outline" onClick={() => setIsProductDialogOpen(false)}>
              취소
            </Button>
            <Button 
              onClick={() => createProductMutation.mutate(newProduct)} 
              disabled={createProductMutation.isPending || !newProduct.title || !newProduct.storeName || !newProduct.originalPrice || !newProduct.discountPrice || !newProduct.category}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createProductMutation.isPending ? '등록 중...' : '할인정보 등록'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 카테고리 이동 다이얼로그 */}
      <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>카테고리 이동</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600">상품: {selectedProduct.title}</p>
                <p className="text-xs text-gray-500">현재 카테고리: {categories.find(c => c.value === selectedProduct.category)?.label}</p>
              </div>
              <div>
                <Label htmlFor="new-category">새 카테고리</Label>
                <Select value={newCategory} onValueChange={setNewCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="카테고리 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.filter(c => c.value !== 'all').map(category => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCategoryDialogOpen(false)}>
              취소
            </Button>
            <Button 
              onClick={() => moveCategoryMutation.mutate({ productId: selectedProduct?.id, category: newCategory })}
              disabled={moveCategoryMutation.isPending || !newCategory}
            >
              이동
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Support Message Detail Dialog */}
      <Dialog open={isMessageDetailOpen} onOpenChange={setIsMessageDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>고객 문의 상세</DialogTitle>
          </DialogHeader>
          {selectedMessage && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">문의 유형</Label>
                  <p className="text-sm text-gray-600">{selectedMessage.category}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">접수일</Label>
                  <p className="text-sm text-gray-600">
                    {new Date(selectedMessage.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium">제목</Label>
                <p className="text-sm text-gray-600">{selectedMessage.subject}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium">문의 내용</Label>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{selectedMessage.message}</p>
                </div>
              </div>
              
              {selectedMessage.adminResponse && (
                <div>
                  <Label className="text-sm font-medium">관리자 답변</Label>
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm whitespace-pre-wrap">{selectedMessage.adminResponse}</p>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">상태</Label>
                  <Badge variant={selectedMessage.status === 'resolved' ? 'default' : 'secondary'}>
                    {selectedMessage.status === 'resolved' ? '답변완료' : '대기중'}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium">답변자</Label>
                  <p className="text-sm text-gray-600">{selectedMessage.adminId || '미답변'}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMessageDetailOpen(false)}>
              닫기
            </Button>
            {selectedMessage && selectedMessage.status !== 'resolved' && (
              <Button onClick={() => handleReplyToMessage(selectedMessage)}>
                답변하기
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Support Reply Dialog */}
      <Dialog open={isReplyDialogOpen} onOpenChange={setIsReplyDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>고객 문의 답변</DialogTitle>
          </DialogHeader>
          {selectedMessage && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">원본 문의</Label>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium">{selectedMessage.subject}</p>
                  <p className="text-sm text-gray-600 mt-1">{selectedMessage.message}</p>
                </div>
              </div>
              
              <div>
                <Label htmlFor="reply-text" className="text-sm font-medium">답변 내용</Label>
                <Textarea
                  id="reply-text"
                  placeholder="고객에게 전달할 답변을 입력해주세요..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReplyDialogOpen(false)}>
              취소
            </Button>
            <Button 
              onClick={handleSubmitReply}
              disabled={replyMutation.isPending || !replyText.trim()}
            >
              {replyMutation.isPending ? '전송 중...' : '답변 전송'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Edit Dialog */}
      <Dialog open={isUserEditDialogOpen} onOpenChange={setIsUserEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>사용자 정보 수정</DialogTitle>
            <DialogDescription>
              사용자의 회원 등급을 변경할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="username" className="text-right">
                  사용자명
                </Label>
                <div className="col-span-3">
                  <p className="text-sm font-medium">{editingUser.username}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="email" className="text-right">
                  이메일
                </Label>
                <div className="col-span-3">
                  <p className="text-sm text-gray-600">{editingUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="membership" className="text-right">
                  회원 등급
                </Label>
                <div className="col-span-3">
                  <Select 
                    value={editingUser.membershipType} 
                    onValueChange={(value) => {
                      const updates = { ...editingUser, membershipType: value };
                      if (value === 'PREMIUM') {
                        // 프리미엄 회원으로 변경할 때 만료일 설정
                        if (!editingUser.membershipExpiry || 
                            new Date(editingUser.membershipExpiry).getFullYear() < 2000) {
                          const defaultExpiry = new Date();
                          defaultExpiry.setMonth(defaultExpiry.getMonth() + 1); // 1개월 후로 설정
                          updates.membershipExpiry = defaultExpiry;
                        }
                      } else if (value === 'FREE') {
                        // 일반 회원으로 변경할 때 만료일 제거
                        updates.membershipExpiry = null;
                      }
                      setEditingUser(updates);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FREE">일반 회원</SelectItem>
                      <SelectItem value="PREMIUM">프리미엄 회원</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {editingUser.membershipType === 'PREMIUM' && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="expiry" className="text-right">
                    만료일
                  </Label>
                  <div className="col-span-3">
                    <Input
                      type="date"
                      value={(() => {
                        if (!editingUser.membershipExpiry) {
                          const defaultDate = new Date();
                          defaultDate.setMonth(defaultDate.getMonth() + 1);
                          return defaultDate.toISOString().split('T')[0];
                        }
                        
                        const expiryDate = new Date(editingUser.membershipExpiry);
                        if (expiryDate.getFullYear() < 2000) {
                          const currentDate = new Date();
                          currentDate.setMonth(currentDate.getMonth() + 1);
                          return currentDate.toISOString().split('T')[0];
                        }
                        
                        return expiryDate.toISOString().split('T')[0];
                      })()}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => {
                        const dateValue = e.target.value;
                        setEditingUser({
                          ...editingUser, 
                          membershipExpiry: dateValue ? new Date(dateValue + 'T00:00:00.000Z') : null
                        });
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">가입일</Label>
                <div className="col-span-3">
                  <p className="text-sm text-gray-600">
                    {new Date(editingUser.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUserEditDialogOpen(false)}>
              취소
            </Button>
            <Button 
              onClick={() => {
                if (editingUser) {
                  updateUserMutation.mutate({
                    id: editingUser.id,
                    membershipType: editingUser.membershipType,
                    membershipExpiry: editingUser.membershipExpiry
                  });
                }
              }}
              disabled={updateUserMutation.isPending}
            >
              {updateUserMutation.isPending ? '업데이트 중...' : '저장'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Search Term Dialog */}
      <Dialog open={isSearchTermDialogOpen} onOpenChange={setIsSearchTermDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingSearchTerm ? '검색어 수정' : '새 검색어 추가'}</DialogTitle>
            <DialogDescription>
              검색창에 표시될 검색어를 추가하거나 수정할 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="search-term" className="text-right">
                검색어
              </Label>
              <Input
                id="search-term"
                className="col-span-3"
                placeholder="검색어를 입력하세요"
                value={newSearchTerm.term}
                onChange={(e) => setNewSearchTerm({...newSearchTerm, term: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="search-category" className="text-right">
                카테고리
              </Label>
              <Select 
                value={newSearchTerm.category} 
                onValueChange={(value) => setNewSearchTerm({...newSearchTerm, category: value})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="카테고리 선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="전체">전체</SelectItem>
                  <SelectItem value="가전/가구">가전/가구</SelectItem>
                  <SelectItem value="패션/미용">패션/미용</SelectItem>
                  <SelectItem value="식료/건강">식료/건강</SelectItem>
                  <SelectItem value="컴퓨터/게임">컴퓨터/게임</SelectItem>
                  <SelectItem value="여행/스포츠">여행/스포츠</SelectItem>
                  <SelectItem value="유아동/키즈">유아동/키즈</SelectItem>
                  <SelectItem value="금융">금융</SelectItem>
                  <SelectItem value="교육">교육</SelectItem>
                  <SelectItem value="반려동물/기타">반려동물/기타</SelectItem>
                  <SelectItem value="해외직구">해외직구</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="search-priority" className="text-right">
                우선순위
              </Label>
              <Select 
                value={newSearchTerm.priority?.toString() || "2"} 
                onValueChange={(value) => setNewSearchTerm({...newSearchTerm, priority: parseInt(value)})}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">높음</SelectItem>
                  <SelectItem value="2">보통</SelectItem>
                  <SelectItem value="1">낮음</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">활성 상태</Label>
              <div className="col-span-3 flex items-center space-x-2">
                <Switch
                  checked={newSearchTerm.isActive}
                  onCheckedChange={(checked) => setNewSearchTerm({...newSearchTerm, isActive: checked})}
                />
                <Label className="text-sm">검색어 활성화</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsSearchTermDialogOpen(false);
              setEditingSearchTerm(null);
              setNewSearchTerm({ term: '', category: '전체', priority: 2, isActive: true });
            }}>
              취소
            </Button>
            <Button 
              onClick={() => {
                if (editingSearchTerm) {
                  updateSearchTermMutation.mutate({
                    id: editingSearchTerm.id,
                    updates: newSearchTerm
                  });
                } else {
                  createSearchTermMutation.mutate(newSearchTerm);
                }
              }}
              disabled={!newSearchTerm.term || createSearchTermMutation.isPending || updateSearchTermMutation.isPending}
            >
              {(createSearchTermMutation.isPending || updateSearchTermMutation.isPending) ? '저장 중...' : (editingSearchTerm ? '수정' : '추가')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 관리자 페이지에도 하단 네비게이션 추가 */}
      <BottomNavigation />
    </div>
  );
}