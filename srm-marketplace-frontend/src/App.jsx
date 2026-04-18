import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import CreateListingPage from './pages/CreateListingPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ListingDetailPage from './pages/ListingDetailPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyListingsPage from './pages/MyListingsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import TransactionsOverviewPage from './pages/TransactionsOverviewPage.jsx'
import TransactionsPage from './pages/TransactionsPage.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/listing/:id" element={<ListingDetailPage />} />
          <Route
            path="/my-listings"
            element={
              <ProtectedRoute>
                <MyListingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <TransactionsOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create"
            element={
              <ProtectedRoute>
                <CreateListingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transaction/:listingId"
            element={
              <ProtectedRoute>
                <TransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
