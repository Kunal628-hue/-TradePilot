import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MarketProvider } from './context/MarketContext';
import Sidebar from './components/Sidebar';
import ArchetypeQuiz from './components/ArchetypeQuiz';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Trade from './pages/Trade';
import Portfolio from './pages/Portfolio';
import Screener from './pages/Screener';
import Orders from './pages/Orders';
import News from './pages/News';
import Alerts from './pages/Alerts';
import Academy from './pages/Academy';
import CommandPalette from './components/CommandPalette';

function ProtectedLayout() {
  const { user, loading, updateProfile } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center">
      <div className="w-10 h-10 border-[3px] border-border-main border-t-accent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/login" />;

  if (!user.archetype) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--color-bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ArchetypeQuiz onComplete={(arch) => updateProfile({ archetype: arch })} />
      </div>
    );
  }

  return (
    <MarketProvider>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar />
        <main style={{ flex: 1, marginLeft: 260, minHeight: '100vh', background: 'var(--color-bg-primary)' }}>
          <Outlet />
        </main>
      </div>
    </MarketProvider>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CommandPalette />
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/trade" element={<Trade />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/screener" element={<Screener />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/news" element={<News />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/academy" element={<Academy />} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
