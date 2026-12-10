import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { ApiError } from './api/client'
import { App } from './App'
import { initializeI18n } from './i18n'
import './styles.css'

const queries = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count === 0 &&
        (!(error instanceof ApiError) || error.status === null || error.status >= 500),
    },
    mutations: { retry: false },
  },
})

void initializeI18n().then(i18n => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queries}>
          <App />
        </QueryClientProvider>
      </I18nextProvider>
    </StrictMode>,
  )
})
