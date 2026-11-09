import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <main className="auth-page"><p className="eyebrow">Loading your workspace…</p></main>;
  return user ? <AppLayout /> : <LoginPage />;
}
