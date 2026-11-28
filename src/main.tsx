import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/feedback/ErrorBoundary.tsx';
import { ThemeProvider } from './theme/ThemeProvider.tsx';
import { ToastProvider } from './components/ui/Toast.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import { RouterProvider } from './router/RouterProvider.tsx';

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
