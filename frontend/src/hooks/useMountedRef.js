import { useEffect, useRef } from 'react';

/**
 * 화면이 아직 열려 있는지 알려 주는 ref.
 * 요청이 끝난 뒤 화면을 옮길 때, 사용자가 그 사이 다른 화면으로 떠났으면 이동하지 않도록 씁니다.
 *
 * 사용 예:
 *   const mountedRef = useMountedRef();
 *   const response = await saveSomething();
 *   if (response.ok && mountedRef.current) navigate(...);
 */
export function useMountedRef() {
  const mountedRef = useRef(false);
  useEffect(() => {
    // StrictMode는 개발 중 effect를 한 번 껐다 켜므로 켜질 때마다 true로 되돌림
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return mountedRef;
}
