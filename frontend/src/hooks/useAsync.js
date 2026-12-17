import { useCallback, useEffect, useState } from 'react';

// fn: Promise를 돌려주는 함수. { data, loading, error, reload } 반환
export function useAsync(fn) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    fn()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  // 다시 불러오기: 로딩 표시는 여기서 켜고(effect 안에서 바로 상태를 바꾸지 않기 위해), 요청은 effect가 함
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setTick((t) => t + 1);
  }, []);
  return { ...state, reload };
}
