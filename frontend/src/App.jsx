import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { user, loading, authError } = useAuth();
  if (loading) return <main className="auth-page"><p className="eyebrow">Loading your workspace…</p></main>;
  if (authError) {
    return (
      <main className="auth-page">
        <section className="paper-card auth-card">
          <p className="eyebrow">Firebase setup required</p>
          <h1>One small setup step.</h1>
          <p>Add the Firebase web-app variables to the Vercel project, then redeploy.</p>
          <p className="form-error">{authError}</p>
        </section>
      </main>
    );
  }
  return user ? <AppLayout /> : <LoginPage />;
}
