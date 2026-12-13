import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { SidebarProvider } from './components/layout/SidebarContext';
import Sidebar from './components/layout/Sidebar';
import Login from './pages/Login';
import EmailVerification from './pages/EmailVerification';
import Dashboard from './pages/Dashboard';
import Trades from './pages/Trades';
import TradeDetail from './pages/TradeDetail';
import Stats from './pages/Stats';
import Calendar from './pages/Calendar';
import Settings from './pages/Settings';
import Status from './pages/Status';
import Accounts from './pages/Accounts';
import Reports from './pages/Reports';
import Notebook from './pages/Notebook';
import Plays from './pages/Plays';
import PropFirms from './pages/PropFirms';

// Protected Route component for authenticated users
function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (!user.emailVerified) {
    return <EmailVerification />;
  }

  return children;
}

export default function App() {
  return (
    <SidebarProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/email-verification" element={<EmailVerification />} />
        <Route path="*" element={
          <ProtectedRoute>
            <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
              <Sidebar />
              <main className="flex-1 overflow-y-auto">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/trades" element={<Trades />} />
                  <Route path="/trades/:id" element={<TradeDetail />} />
                  <Route path="/stats" element={<Stats />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/status" element={<Status />} />
                  <Route path="/accounts" element={<Accounts />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/notebook" element={<Notebook />} />
                  <Route path="/plays" element={<Plays />} />
                  <Route path="/prop-firms" element={<PropFirms />} />
                  {/* Admin-only routes */}
                  <Route path="/admin" element={
                    <AdminProtectedRoute>
                      <AdminPage />
                    </AdminProtectedRoute>
                  } />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </ProtectedRoute>
        } />
      </Routes>
    </SidebarProvider>
  );
}

// Helper component for admin-only routes
function AdminProtectedRoute({ children }: { children: JSX.Element }) {
  const { isAdmin, user } = useAuth();

  if (!user) {
    return <Login />;
  }

  if (!isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Accès refusé
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Cette page est réservée aux administrateurs.
          </p>
          <Navigate to="/dashboard" replace />
        </div>
      </div>
    );
  }

  return children;
}

// Placeholder Admin page
function AdminPage() {
  const { user } = useAuth();
  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Admin Panel
      </h1>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
        <p className="text-gray-600 dark:text-gray-400">
          Connecté en tant que: <strong className="text-primary-600">{user?.email}</strong>
        </p>
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Fonctionnalités d'administration proviennent prochainement...
        </p>
      </div>
    </div>
  );
}