import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// 전역 오류 처리
window.addEventListener('unhandledrejection', (event) => {
  console.warn('[Web App] Unhandled Promise Rejection:', event.reason);
  // Promise rejection을 방지하지만 로그는 남김
  event.preventDefault();
});

window.addEventListener('error', (event) => {
  console.warn('[Web App] Global Error:', event.error);
});

// PWA 서비스 워커 등록 (일시적으로 비활성화)
// if ('serviceWorker' in navigator) {
//   window.addEventListener('load', async () => {
//     try {
//       const registration = await navigator.serviceWorker.register('/sw.js');
//       console.log('[PWA] 서비스 워커 등록 성공:', registration.scope);
//       
//       // 서비스 워커 업데이트 확인
//       registration.addEventListener('updatefound', () => {
//         const newWorker = registration.installing;
//         if (newWorker) {
//           newWorker.addEventListener('statechange', () => {
//             if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
//               console.log('[PWA] 새로운 버전이 사용 가능합니다.');
//               // 사용자에게 새로고침 권유할 수 있음
//             }
//           });
//         }
//       });
//       
//     } catch (error) {
//       console.warn('[PWA] 서비스 워커 등록 실패:', error);
//     }
//   });

//   // 서비스 워커 메시지 처리
//   navigator.serviceWorker.addEventListener('message', event => {
//     console.log('[PWA] 서비스 워커 메시지:', event.data);
//   });
// }

// 앱 설치 가능 여부 확인
let deferredPrompt: any;
window.addEventListener('beforeinstallprompt', (e) => {
  console.log('[PWA] 앱 설치 가능');
  e.preventDefault();
  deferredPrompt = e;
});

// 앱 설치 완료 처리
window.addEventListener('appinstalled', () => {
  console.log('[PWA] 앱이 홈 화면에 설치되었습니다');
  deferredPrompt = null;
});

createRoot(document.getElementById("root")!).render(<App />);
