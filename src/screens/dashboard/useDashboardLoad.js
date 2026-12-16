import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

export default function useDashboardLoad(load) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const currentRequest = useRef(null);

  const refresh = useCallback(() => {
    currentRequest.current?.abort();
    const controller = new AbortController();
    currentRequest.current = controller;
    setState({ loading: true, data: null, error: null });

    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ loading: false, data, error: null });
    }, error => {
      if (!controller.signal.aborted) setState({ loading: false, data: null, error });
    });

  }, [load]);

  useFocusEffect(useCallback(() => {
    refresh();
    return () => currentRequest.current?.abort();
  }, [refresh]));

  return { ...state, refresh };
}
