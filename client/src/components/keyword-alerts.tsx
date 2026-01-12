import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Bell, BellOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { KeywordAlert } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

export default function KeywordAlerts() {
  const [newKeyword, setNewKeyword] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: keywordAlerts = [], isLoading } = useQuery<KeywordAlert[]>({
    queryKey: ['/api/user/keyword-alerts'],
  });

  const createKeywordMutation = useMutation({
    mutationFn: async (keyword: string) => {
      const response = await fetch('/api/user/keyword-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword }),
      });
      if (!response.ok) throw new Error('Failed to create keyword alert');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/keyword-alerts'] });
      setNewKeyword('');
      toast({ title: "성공", description: "키워드 알림이 등록되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "키워드 알림 등록에 실패했습니다.", variant: "destructive" });
    },
  });

  const deleteKeywordMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/user/keyword-alerts/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete keyword alert');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/keyword-alerts'] });
      toast({ title: "성공", description: "키워드 알림이 삭제되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "키워드 알림 삭제에 실패했습니다.", variant: "destructive" });
    },
  });

  const toggleKeywordMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await fetch(`/api/user/keyword-alerts/${id}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      if (!response.ok) throw new Error('Failed to toggle keyword alert');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/keyword-alerts'] });
      toast({ title: "성공", description: "알림 상태가 변경되었습니다." });
    },
    onError: () => {
      toast({ title: "오류", description: "알림 상태 변경에 실패했습니다.", variant: "destructive" });
    },
  });

  const handleAddKeyword = () => {
    if (!newKeyword.trim()) {
      toast({ title: "오류", description: "키워드를 입력해주세요.", variant: "destructive" });
      return;
    }
    
    if (keywordAlerts.some(alert => alert.keyword.toLowerCase() === newKeyword.toLowerCase())) {
      toast({ title: "오류", description: "이미 등록된 키워드입니다.", variant: "destructive" });
      return;
    }

    createKeywordMutation.mutate(newKeyword.trim());
  };

  const handleDeleteKeyword = (id: number) => {
    deleteKeywordMutation.mutate(id);
  };

  const handleToggleKeyword = (id: number, isActive: boolean) => {
    toggleKeywordMutation.mutate({ id, isActive });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddKeyword();
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            키워드 알림 관리
          </CardTitle>
          <p className="text-sm text-gray-600">
            원하는 키워드를 등록하면 관련 상품이 업로드될 때 알림을 받을 수 있습니다.
          </p>
        </CardHeader>
        <CardContent>
          {/* Add new keyword */}
          <div className="flex gap-2 mb-6">
            <Input
              placeholder="알림받을 키워드를 입력하세요 (예: 아이폰, 삼성, 나이키)"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1"
            />
            <Button 
              onClick={handleAddKeyword}
              disabled={createKeywordMutation.isPending}
              size="sm"
            >
              <Plus className="h-4 w-4 mr-1" />
              추가
            </Button>
          </div>

          {/* Keyword list */}
          {isLoading ? (
            <div className="space-y-3">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : keywordAlerts.length > 0 ? (
            <div className="space-y-3">
              {keywordAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between p-3 border rounded-lg bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    {alert.isActive ? (
                      <Bell className="h-4 w-4 text-blue-500" />
                    ) : (
                      <BellOff className="h-4 w-4 text-gray-400" />
                    )}
                    <div>
                      <span className="font-medium">{alert.keyword}</span>
                      <p className="text-xs text-gray-500">
                        등록일: {new Date(alert.createdAt).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant={alert.isActive ? "default" : "secondary"}>
                      {alert.isActive ? "활성" : "비활성"}
                    </Badge>
                    <Switch
                      checked={alert.isActive ?? true}
                      onCheckedChange={(checked) => handleToggleKeyword(alert.id, checked)}
                      disabled={toggleKeywordMutation.isPending}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteKeyword(alert.id)}
                      disabled={deleteKeywordMutation.isPending}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Bell className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">등록된 키워드 알림이 없습니다.</p>
              <p className="text-xs mt-1">위에서 키워드를 추가해보세요.</p>
            </div>
          )}

          {/* Info */}
          <div className="mt-6 p-3 bg-blue-50 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-1">알림 받는 방법</h4>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• 등록한 키워드가 포함된 상품이 업로드되면 자동으로 알림이 발송됩니다</li>
              <li>• 상품명과 설명에서 키워드를 검색합니다</li>
              <li>• 알림은 마이페이지 알림에서 확인할 수 있습니다</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}