import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from '../../stores/useToastStore';
import { usePwaStore, type BeforeInstallPromptEvent } from '../../stores/usePwaStore';

export function PwaLifecycleManager() {
  const location = useLocation();
  const isExamRoute = location.pathname.startsWith('/exam/') && location.pathname !== '/exam/setup';
  const toastShownForRefresh = useRef(false);

  const setOnline = usePwaStore((s) => s.setOnline);
  const setInstalled = usePwaStore((s) => s.setInstalled);
  const setInstallPrompt = usePwaStore((s) => s.setInstallPrompt);
  const setNeedRefreshStore = usePwaStore((s) => s.setNeedRefresh);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onOfflineReady() {
      toast.info('Aplikasi siap offline', 'CBT Lab telah tersimpan di perangkat dan dapat dipakai tanpa internet.');
    },
  });

  useEffect(() => {
    setNeedRefreshStore(needRefresh);
  }, [needRefresh, setNeedRefreshStore]);

  // Safe Update Guard: tunda prompt update SW selama pengguna sedang ujian aktif
  useEffect(() => {
    if (needRefresh && !isExamRoute && !toastShownForRefresh.current) {
      toastShownForRefresh.current = true;
      toast.info('Pembaruan aplikasi tersedia', 'Muat ulang untuk mendapatkan versi CBT Lab terbaru.', {
        durationMs: 12000,
        action: {
          label: 'Muat Ulang Sekarang',
          onClick: () => {
            void updateServiceWorker(true);
          },
        },
      });
    }
  }, [needRefresh, isExamRoute, updateServiceWorker]);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      toast.info('Koneksi kembali online', 'Seluruh data lokal tetap aman tersinkronisasi di perangkat.');
    };
    const handleOffline = () => {
      setOnline(false);
      toast.warning(
        'Mode offline aktif',
        'Kamu tetap bisa mengerjakan ujian, import file lokal, dan review pembahasan tanpa internet.'
      );
    };
    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setInstalled(true);
      toast.success('CBT Lab berhasil di-install', 'Sekarang kamu bisa membukanya langsung dari layar perangkat.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [setOnline, setInstallPrompt, setInstalled]);

  return null;
}
