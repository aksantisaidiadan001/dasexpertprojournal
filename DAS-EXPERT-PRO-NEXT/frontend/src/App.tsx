import { Routes, Route, Navigate } from 'react-router-dom';
import { SidebarProvider } from './components/layout/SidebarContext';
import Sidebar from './components/layout/Sidebar';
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

export default function App() {
  return (
    <SidebarProvider>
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </SidebarProvider>
  );
}