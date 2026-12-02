/**
 * 배포된 앱에서만 서비스 워커를 등록한다 (오프라인 실행·홈 화면 설치용).
 * 개발 서버에서는 저장된 옛 파일이 보이면 헷갈리므로 등록하지 않는다.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    // 등록에 실패해도 앱은 그대로 쓸 수 있으므로 조용히 넘어간다 (오프라인 실행만 안 된다)
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  });
}
