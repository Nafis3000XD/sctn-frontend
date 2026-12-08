import { useEffect } from 'react';

export function useVisiblePolling(refresh: (signal: AbortSignal) => Promise<void>, interval: number, enabled = true, revision = 0) {
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;

    const run = async () => {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      try {
        await refresh(controller.signal);
      } finally {
        if (request === controller) {
          request = undefined;
          timer = setTimeout(run, interval);
        }
      }
    };

    const stop = () => {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
    };
    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else void run();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    void run();
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stop();
    };
  }, [enabled, interval, refresh, revision]);
}
