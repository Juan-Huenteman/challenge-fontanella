'use client';

import { Toaster } from 'sonner';

export function ApiToaster() {
  return (
    <Toaster
      position="top-right"
      closeButton
      richColors
      expand
      visibleToasts={4}
      toastOptions={{
        classNames: {
          toast: 'text-slate-900',
          title: 'font-medium',
          description: 'text-slate-600 font-mono text-xs',
        },
      }}
    />
  );
}
