import { useIsFocused } from 'expo-router';
import { useEffect, useCallback, useRef, useState } from 'react';

export default function useDashboardLoad(load) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const currentRequest = useRef(null);

  const refresh = useCallback(() => {
    currentRequest.current?.abort();
    const controller = new AbortController();
    currentRequest.current = controller;
    setState({ loading: true, data: null, error: null });

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ loading: false, data, error: null });
      },
      (error) => {
        if (!controller.signal.aborted) setState({ loading: false, data: null, error });
      },
    );
  }, [load]);

  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    // Allow the protected route to mount and cancel work if it loses focus immediately.
    const frame = requestAnimationFrame(refresh);
    return () => {
      cancelAnimationFrame(frame);
      currentRequest.current?.abort();
    };
  }, [refresh, focused]);

  return { ...state, refresh };
}
