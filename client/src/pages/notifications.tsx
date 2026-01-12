import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/header';
import BottomNavigation from '@/components/bottom-navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Bell, Settings, Clock, ArrowLeft } from 'lucide-react';
import KeywordAlerts from '@/components/keyword-alerts';
import { Notification } from '@shared/schema';

export default function NotificationsPage() {
  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
  });

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return '방금 전';
    if (diffInMinutes < 60) return `${diffInMinutes}분 전`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}시간 전`;
    return `${Math.floor(diffInMinutes / 1440)}일 전`;
  };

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
            <h1 className="text-lg font-bold text-gray-900">알림</h1>
          </div>
        </div>
      </div>
      
      <main className="pt-28 pb-20">
        <div className="px-4">
          <Tabs defaultValue="alerts" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="alerts" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                알림 설정
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                알림 내역
              </TabsTrigger>
            </TabsList>

            <TabsContent value="alerts" className="mt-6">
              <KeywordAlerts />
            </TabsContent>

            <TabsContent value="history" className="mt-6">
              <div className="max-w-2xl mx-auto">
                {isLoading ? (
                  <div className="space-y-4">
                    {Array(5).fill(0).map((_, i) => (
                      <div key={i} className="h-20 bg-gray-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : notifications.length > 0 ? (
                  <div className="space-y-3">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 border rounded-lg ${
                          notification.isRead 
                            ? 'bg-white border-gray-200' 
                            : 'bg-blue-50 border-blue-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900">
                                {notification.title}
                              </h4>
                              {!notification.isRead && (
                                <Badge variant="default" className="text-xs">
                                  새 알림
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mb-2">
                              {notification.message}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Clock className="h-3 w-3" />
                              {formatTimeAgo(notification.createdAt.toString())}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Bell className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      알림이 없습니다
                    </h3>
                    <p className="text-gray-500 text-sm">
                      키워드 알림을 설정하면 관련 상품 업로드 시 알림을 받을 수 있습니다.
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      
      <BottomNavigation />
    </div>
  );
}