import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { applyTheme } from './lib/theme';
import './lib/install';
import { initNative } from './lib/native';
applyTheme();
initNative();
import { DialogProvider, ToastProvider } from './ui';
import StudentApp from './student/StudentApp';

// Ostale površine se učitavaju tek kad zatrebaju (student ne preuzima kod skenera ni HQ-a)
const Skener = lazy(() => import('./skener/Skener'));
const Referada = lazy(() => import('./referada/Referada'));
const HQ = lazy(() => import('./hq/HQ'));
const Privatnost = lazy(() => import('./legal/Privatnost'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <DialogProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/skener/*" element={<Skener />} />
            <Route path="/referada/*" element={<Referada />} />
            <Route path="/hq/*" element={<HQ />} />
            <Route path="/privatnost" element={<Privatnost />} />
            <Route path="/*" element={<StudentApp />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      </DialogProvider>
    </ToastProvider>
  </StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/sw.js').catch(() => {});
