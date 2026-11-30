import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/outfit';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { ThemeProvider } from './lib/theme.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';
import { ADMIN_BASE } from './lib/owner.js';

// The dashboard is code-split so visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path={`${ADMIN_BASE}/*`}
            element={
              <Suspense fallback={<div className="min-h-[100dvh] bg-bg" />}>
                <AdminApp />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
);
