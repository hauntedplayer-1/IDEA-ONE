import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';
import { ProductivityProvider } from './context/ProductivityContext';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <main className="auth-page"><p className="eyebrow">Loading your workspace…</p></main>;
  if (!user) return <LoginPage />;

  return (
    <ProductivityProvider key={user.id} userId={user.id}>
      <AppLayout />
    </ProductivityProvider>
  );
}
