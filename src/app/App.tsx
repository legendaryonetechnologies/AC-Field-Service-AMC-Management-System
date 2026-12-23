import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { AppRouter } from './router';
import { initializeDatabaseIfNeeded } from '@/database/seed';
import { syncNotifications } from '@/domain/notifications';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { BRAND } from '@/config/brand';

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initializeDatabaseIfNeeded();
        await syncNotifications();
        if (mounted) setReady(true);
      } catch (err) {
        if (mounted) setError((err as Error).message);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="panel-card max-w-md w-full p-6 text-center space-y-3">
          <BrandLogo size="lg" className="justify-center" />
          <h1 className="font-display font-bold text-lg text-[#C54A4A]">Local Database Error</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#142B40] text-white p-6 gap-4">
        <BrandLogo size="lg" inverted />
        <div className="text-center space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">{BRAND.shortName}</h1>
          <p className="text-xs text-[#8FAEC2]">{BRAND.tagline}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#70DDF2]">
          <span className="h-2 w-2 rounded-full bg-[#70DDF2] animate-pulse" />
          Initialising local IndexedDB workspace...
        </div>
        <DeveloperCredit inverted className="mt-4" />
      </div>
    );
  }

  return (
    <>
      <AppRouter />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}

export default App;
