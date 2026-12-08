import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/golos-text'
import '@fontsource-variable/playfair-display'
import { AdminPage } from './admin/AdminPage'
import { AuthPage } from './auth/AuthPage'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth } from './auth/RequireAuth'
import { BookingsPage } from './bookings/BookingsPage'
import { CatalogPage } from './catalog/CatalogPage'
import { QuestPage } from './catalog/QuestPage'
import { Notice } from './ui/Feedback'
import { Shell } from './ui/Shell'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<CatalogPage />} />
            <Route path="quests/:id" element={<QuestPage />} />
            <Route path="login" element={<AuthPage key="login" />} />
            <Route path="register" element={<AuthPage key="register" register />} />
            <Route element={<RequireAuth role="client" />}>
              <Route path="bookings" element={<main className="container inner-page" id="main"><BookingsPage /></main>} />
            </Route>
            <Route element={<RequireAuth role="admin" />}>
              <Route path="admin" element={<Navigate to="/admin/quests" replace />} />
              <Route path="admin/:resource" element={<AdminPage />} />
            </Route>
            <Route path="*" element={<main className="container inner-page" id="main">
              <Notice title="Страница не найдена" action={<Link className="button button-outline" to="/">В каталог</Link>} />
            </main>} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
