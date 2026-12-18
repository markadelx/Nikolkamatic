import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { installNativeIPadGuards } from './utils/pwa';
import './index.css';

installNativeIPadGuards();

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Non-fatal in environments that restrict service workers (e.g., private browsing)
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
