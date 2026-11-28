
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './components/DashboardLayout';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateQRPage } from './pages/CreateQRPage';
import { QRDetailPage } from './pages/QRDetailPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import QRListPage from './pages/QRListPage';
import { QRRedirectPage } from './pages/QRRedirectPage';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public pages */}
              <Route
                path="/"
                element={<LandingPage />}
              />

              <Route
                path="/login"
                element={<AuthPage mode="login" />}
              />

              <Route
                path="/signup"
                element={<AuthPage mode="signup" />}
              />

              <Route
                path="/r/:id"
                element={<QRRedirectPage />}
              />

              {/* Protected application */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route
                    path="/dashboard"
                    element={<DashboardPage />}
                  />

                  <Route
                    path="/create"
                    element={<CreateQRPage />}
                  />

                  <Route
                    path="/qr/:id"
                    element={<QRDetailPage />}
                  />

                  <Route
                    path="/analytics"
                    element={<AnalyticsPage />}
                  />

                  <Route
                    path="/my-qr-codes"
                    element={<QRListPage />}
                  />
                </Route>
              </Route>

              {/* Unknown route */}
              <Route
                path="*"
                element={
                  <Navigate
                    to="/"
                    replace
                  />
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
