import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from './usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-warning text-white px-3.5 py-2 text-xs font-medium shadow-overlay"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>You are offline — cached studio assets remain available.</span>
    </div>
  );
}
