// CLIPIT Service Worker - v1.0.0
const CACHE_NAME = 'clipit-v1.0.0';
const STATIC_CACHE = 'clipit-static-v1.0.0';
const DYNAMIC_CACHE = 'clipit-dynamic-v1.0.0';
const IMAGE_CACHE = 'clipit-images-v1.0.0';

// 캐시할 정적 자원들
const STATIC_FILES = [
  '/',
  '/index.html',
  '/src/main.tsx',
  '/src/App.tsx',
  '/src/index.css',
  '/manifest.json',
  '/icon-192x192.png',
  '/icon-512x512.png'
];

// 캐시할 API 엔드포인트들
const API_ENDPOINTS = [
  '/api/discounts/hot',
  '/api/discounts/premium',
  '/api/discounts/featured',
  '/api/discounts/community',
  '/api/stores/new',
  '/api/announcements'
];

// 오프라인 페이지 HTML
const OFFLINE_PAGE = `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CLIPIT - 오프라인</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
        }
        .offline-container {
            text-align: center;
            padding: 2rem;
            max-width: 400px;
        }
        .offline-icon {
            width: 120px;
            height: 120px;
            margin: 0 auto 2rem;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 3rem;
        }
        h1 { margin: 0 0 1rem; font-size: 1.5rem; }
        p { margin: 0 0 2rem; opacity: 0.9; line-height: 1.6; }
        .retry-btn {
            background: rgba(255, 255, 255, 0.2);
            border: 2px solid rgba(255, 255, 255, 0.3);
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            cursor: pointer;
            font-size: 1rem;
            transition: all 0.3s ease;
        }
        .retry-btn:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: translateY(-2px);
        }
    </style>
</head>
<body>
    <div class="offline-container">
        <div class="offline-icon">📡</div>
        <h1>인터넷 연결이 필요합니다</h1>
        <p>현재 오프라인 상태입니다. 인터넷 연결을 확인하고 다시 시도해주세요.</p>
        <button class="retry-btn" onclick="window.location.reload()">다시 시도</button>
    </div>
</body>
</html>
`;

// 서비스 워커 설치
self.addEventListener('install', event => {
  console.log('[SW] 서비스 워커 설치 중...');
  
  event.waitUntil(
    Promise.all([
      // 정적 파일 캐시
      caches.open(STATIC_CACHE).then(cache => {
        console.log('[SW] 정적 파일 캐시 중...');
        return cache.addAll(STATIC_FILES);
      }),
      // 오프라인 페이지 캐시
      caches.open(DYNAMIC_CACHE).then(cache => {
        return cache.put('/offline', new Response(OFFLINE_PAGE, {
          headers: { 'Content-Type': 'text/html' }
        }));
      })
    ]).then(() => {
      console.log('[SW] 설치 완료');
      return self.skipWaiting();
    })
  );
});

// 서비스 워커 활성화
self.addEventListener('activate', event => {
  console.log('[SW] 서비스 워커 활성화 중...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // 이전 버전 캐시 삭제
          if (cacheName !== STATIC_CACHE && 
              cacheName !== DYNAMIC_CACHE && 
              cacheName !== IMAGE_CACHE) {
            console.log('[SW] 이전 캐시 삭제:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[SW] 활성화 완료');
      return self.clients.claim();
    })
  );
});

// 네트워크 요청 가로채기
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  
  // HTML 요청 처리
  if (request.headers.get('Accept')?.includes('text/html')) {
    event.respondWith(handleNavigationRequest(request));
    return;
  }
  
  // API 요청 처리
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }
  
  // 이미지 요청 처리
  if (request.headers.get('Accept')?.includes('image/')) {
    event.respondWith(handleImageRequest(request));
    return;
  }
  
  // 정적 파일 요청 처리
  event.respondWith(handleStaticRequest(request));
});

// 네비게이션 요청 처리 (HTML 페이지)
async function handleNavigationRequest(request) {
  try {
    // 네트워크 우선 시도
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      return networkResponse;
    }
  } catch (error) {
    console.log('[SW] 네트워크 오류, 캐시에서 찾는 중...');
  }
  
  // 캐시에서 찾기
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // 오프라인 페이지 반환
  return caches.match('/offline');
}

// API 요청 처리
async function handleApiRequest(request) {
  const url = new URL(request.url);
  
  try {
    // 네트워크 우선 시도
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // 성공적인 응답은 캐시에 저장
      if (request.method === 'GET' && API_ENDPOINTS.some(endpoint => url.pathname.includes(endpoint))) {
        const cache = await caches.open(DYNAMIC_CACHE);
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    }
  } catch (error) {
    console.log('[SW] API 네트워크 오류:', error);
  }
  
  // GET 요청의 경우 캐시에서 찾기
  if (request.method === 'GET') {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      console.log('[SW] 캐시된 API 응답 반환:', request.url);
      return cachedResponse;
    }
  }
  
  // 오프라인 상태에서 POST/PUT/DELETE 요청 처리
  if (request.method !== 'GET') {
    return new Response(JSON.stringify({
      error: '오프라인 상태에서는 이 작업을 수행할 수 없습니다.',
      offline: true
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  // 기본 오류 응답
  return new Response(JSON.stringify({
    error: '데이터를 불러올 수 없습니다.',
    offline: true
  }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' }
  });
}

// 이미지 요청 처리
async function handleImageRequest(request) {
  try {
    // 캐시 우선 확인
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // 네트워크에서 가져오기
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      // 이미지 캐시에 저장
      const cache = await caches.open(IMAGE_CACHE);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
  } catch (error) {
    console.log('[SW] 이미지 로드 오류:', error);
  }
  
  // 기본 이미지 반환 (SVG 플레이스홀더)
  const placeholder = `
    <svg width="300" height="200" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f3f4f6"/>
      <text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="#9ca3af">이미지를 불러올 수 없습니다</text>
    </svg>
  `;
  
  return new Response(placeholder, {
    headers: { 'Content-Type': 'image/svg+xml' }
  });
}

// 정적 파일 요청 처리
async function handleStaticRequest(request) {
  try {
    // 캐시 우선 확인
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // 네트워크에서 가져오기
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      // 정적 파일 캐시에 저장
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] 정적 파일 오류:', error);
    throw error;
  }
}

// 백그라운드 동기화
self.addEventListener('sync', event => {
  console.log('[SW] 백그라운드 동기화:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(syncData());
  }
});

// 푸시 알림 처리
self.addEventListener('push', event => {
  console.log('[SW] 푸시 알림 수신');
  
  if (!event.data) return;
  
  const data = event.data.json();
  const options = {
    body: data.body || '새로운 할인 정보가 있습니다!',
    icon: '/icon-192x192.png',
    badge: '/icon-96x96.png',
    vibrate: [100, 50, 100],
    data: data.url || '/',
    actions: [
      {
        action: 'open',
        title: '보기',
        icon: '/icon-96x96.png'
      },
      {
        action: 'close',
        title: '닫기'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title || 'CLIPIT', options)
  );
});

// 알림 클릭 처리
self.addEventListener('notificationclick', event => {
  console.log('[SW] 알림 클릭:', event);
  
  event.notification.close();
  
  if (event.action === 'open' || !event.action) {
    const urlToOpen = event.notification.data || '/';
    
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then(clientList => {
        // 기존 창이 있으면 포커스
        for (let client of clientList) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        
        // 새 창 열기
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
    );
  }
});

// 데이터 동기화 함수
async function syncData() {
  try {
    console.log('[SW] 데이터 동기화 시작');
    
    // 중요한 API 엔드포인트들 새로고침
    const cache = await caches.open(DYNAMIC_CACHE);
    
    for (const endpoint of API_ENDPOINTS) {
      try {
        const response = await fetch(endpoint);
        if (response.ok) {
          await cache.put(endpoint, response.clone());
        }
      } catch (error) {
        console.log('[SW] 동기화 실패:', endpoint, error);
      }
    }
    
    console.log('[SW] 데이터 동기화 완료');
  } catch (error) {
    console.error('[SW] 동기화 오류:', error);
  }
}

// 메시지 처리
self.addEventListener('message', event => {
  console.log('[SW] 메시지 수신:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

console.log('[SW] CLIPIT 서비스 워커 로드됨 - v1.0.0');