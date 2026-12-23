import '@fontsource-variable/manrope';
import '@fontsource/ubuntu-mono/400.css';
import './app/globals.css';

import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './app/App';
import { GmlContextInitializer } from '@/core/components/GmlContextInitializer';
import { QueryProvider, ThemeProvider, TooltipProvider } from '@/core/providers';
import { Toaster } from '@/shared/ui/sonner';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <GmlContextInitializer />
    <QueryProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <TooltipProvider>
          <App />
        </TooltipProvider>
        <Toaster position="top-right" />
      </ThemeProvider>
    </QueryProvider>
  </BrowserRouter>,
);
