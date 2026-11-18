import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/layout/Icon';

export default function LoginPage() {
  const { signInWithGoogle, callbackError } = useAuth();
  const [error, setError] = useState(callbackError ? 'Google could not complete sign-in. Please try again.' : '');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      setError('Google sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card paper-card" aria-labelledby="login-title">
        <div className="brand-mark"><Icon name="cup" size={24} /></div>
        <p className="eyebrow mt-5">Idea-One workspace</p>
        <h1 id="login-title">Make space for better study.</h1>
        <p>Sign in to keep your focus sessions, tasks, diary, and study tools private to you.</p>
        <button type="button" className="btn btn-primary auth-google-button" onClick={handleGoogleSignIn} disabled={submitting}>
          <span className="google-mark" aria-hidden="true">G</span>
          {submitting ? 'Opening Google…' : 'Continue with Google'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        <nav className="info-links"><a href="#privacy">Privacy policy</a><a href="#creators">About the creators</a></nav>
      </section>
    </main>
  );
}
