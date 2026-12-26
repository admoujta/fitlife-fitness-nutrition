import { onMealsChanged } from '../../services/mealEvents';
import { useIsFocused } from 'expo-router';
import { useEffect, useCallback, useRef, useState } from 'react';

export default function useDashboardLoad(load, { meals = false, retain = false } = {}) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const currentRequest = useRef(null);

  const refresh = useCallback(() => {
    currentRequest.current?.abort();
    const controller = new AbortController();
    currentRequest.current = controller;
    setState((old) => ({ loading: true, data: retain ? old.data : null, error: null }));

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ loading: false, data, error: null });
      },
      (error) => {
        if (!controller.signal.aborted)
          setState((old) => ({ loading: false, data: retain ? old.data : null, error }));
      },
    );
  }, [load, retain]);

  const focused = useIsFocused();
  useEffect(() => {
    if (!meals) return;
    return onMealsChanged(() => {
      if (focused) refresh();
      else setState({ loading: true, data: null, error: null });
    });
  }, [focused, meals, refresh]);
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
