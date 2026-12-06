import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/feedback/ErrorBoundary.tsx';
import { ThemeProvider } from './theme/ThemeProvider.tsx';
import { ToastProvider } from './components/ui/Toast.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import { RouterProvider } from './router/RouterProvider.tsx';
import { registerSW } from 'virtual:pwa-register';
import { isCapacitorNativeRuntime } from './lib/runtime-config.ts';

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  !isCapacitorNativeRuntime()
) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary scope="app">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider>
              <App />
            </RouterProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
);
