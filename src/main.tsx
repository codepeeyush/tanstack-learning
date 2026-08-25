import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

import { queryClient } from './lib/queryClient'
import App from './App'
import './index.css'

/**
 * QueryClientProvider puts the cache on React context so every hook below
 * can reach it. It goes as high in the tree as possible.
 *
 * ReactQueryDevtools is the single most valuable thing in this file. Open it
 * (bottom-left flower button) and keep it open for the entire time you are
 * learning. You are not learning React Query by reading — you are learning it
 * by watching entries in that panel go fresh -> stale -> fetching -> inactive.
 *
 * StrictMode double-invokes effects in development, so you will occasionally
 * see two mounts. That is React, not Query.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
  </StrictMode>,
)
