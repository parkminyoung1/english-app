import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AppDataProvider } from './context/AppDataContext';
import { SyncProvider } from './context/SyncContext';
import { registerServiceWorker } from './lib/registerServiceWorker';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import './styles/global.css';

registerServiceWorker();

const container = document.getElementById('root');
if (!container) {
  throw new Error('root 요소를 찾을 수 없습니다.');
}

createRoot(container).render(
  <StrictMode>
    <AppDataProvider>
      <SyncProvider>
        <App />
      </SyncProvider>
    </AppDataProvider>
  </StrictMode>,
);
