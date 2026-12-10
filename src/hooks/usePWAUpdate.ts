import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'latest'
  | 'available'
  | 'offline'
  | 'unsupported';

export function usePWAUpdate() {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const lastAutoCheckRef = useRef<number>(0);

  const [isChecking, setIsChecking] = useState(false);
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [dismissedBanner, setDismissedBanner] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      registrationRef.current = registration;

      if (registration.waiting) {
        setNeedRefresh(true);
        setCheckStatus('available');
      }

      if (navigator.onLine) {
        lastAutoCheckRef.current = Date.now();
        registration.update().catch(() => {});
      }
    },
    onRegisterError() {
      // Игнорируем в средах без поддержки Service Worker
    },
  });

  useEffect(() => {
    if (needRefresh) {
      setCheckStatus('available');
      setDismissedBanner(false);
    }
  }, [needRefresh]);

  useEffect(() => {
    const triggerBackgroundCheck = () => {
      const reg = registrationRef.current;
      if (!reg || !navigator.onLine) return;
      const now = Date.now();
      if (now - lastAutoCheckRef.current < 30_000) return;
      lastAutoCheckRef.current = now;
      reg.update().catch(() => {});
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerBackgroundCheck();
      }
    };

    window.addEventListener('focus', triggerBackgroundCheck);
    window.addEventListener('online', triggerBackgroundCheck);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intervalId = window.setInterval(triggerBackgroundCheck, 30 * 60 * 1000);

    return () => {
      window.removeEventListener('focus', triggerBackgroundCheck);
      window.removeEventListener('online', triggerBackgroundCheck);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, []);

  const checkForUpdate = useCallback(async () => {
    if (!navigator.onLine) {
      setCheckStatus('offline');
      return;
    }

    const reg = registrationRef.current;
    if (!reg) {
      if ('serviceWorker' in navigator) {
        try {
          const existing = await navigator.serviceWorker.getRegistration();
          if (existing) {
            registrationRef.current = existing;
          } else {
            setCheckStatus('unsupported');
            return;
          }
        } catch {
          setCheckStatus('unsupported');
          return;
        }
      } else {
        setCheckStatus('unsupported');
        return;
      }
    }

    const activeReg = registrationRef.current;
    if (!activeReg) {
      setCheckStatus('unsupported');
      return;
    }

    setIsChecking(true);
    setCheckStatus('checking');

    try {
      await activeReg.update();

      // Даём новому Service Worker секунду на скачивание и переход в waiting
      if (activeReg.installing) {
        await new Promise<void>((resolve) => {
          const worker = activeReg.installing;
          if (!worker) {
            resolve();
            return;
          }
          const timer = window.setTimeout(resolve, 4000);
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' || worker.state === 'redundant') {
              window.clearTimeout(timer);
              resolve();
            }
          });
        });
      }

      if (activeReg.waiting) {
        setNeedRefresh(true);
        setCheckStatus('available');
        setDismissedBanner(false);
      } else {
        setCheckStatus((prev) => (prev === 'available' ? 'available' : 'latest'));
      }
    } catch {
      setCheckStatus(navigator.onLine ? 'latest' : 'offline');
    } finally {
      setIsChecking(false);
    }
  }, [setNeedRefresh]);

  const applyUpdate = useCallback(async () => {
    setIsApplying(true);
    try {
      const reg = registrationRef.current;
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      await updateServiceWorker(true);
    } catch {
      window.location.reload();
    }

    // Страховка на случай, если iOS Safari не перезагрузил вкладку по controllerchange
    window.setTimeout(() => {
      window.location.reload();
    }, 1200);
  }, [updateServiceWorker]);

  const buildDateFormatted = useMemo(() => {
    try {
      const raw = typeof __APP_BUILD_DATE__ !== 'undefined' ? __APP_BUILD_DATE__ : '';
      if (!raw) return 'текущая сборка';
      const date = new Date(raw);
      return date.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'текущая сборка';
    }
  }, []);

  return {
    needRefresh,
    isChecking,
    isApplying,
    checkStatus,
    dismissedBanner,
    dismissBanner: () => setDismissedBanner(true),
    checkForUpdate,
    applyUpdate,
    buildDateFormatted,
  };
}
