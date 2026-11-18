import {useEffect,useState} from 'react';
import PublicPage from './pages/PublicPage';
import {confirmLeavingEdits} from './lib/pendingChanges';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import { useAuth } from './context/AuthContext';
import { ProductivityProvider } from './context/ProductivityContext';

export default function App() {
  const [page,setPage]=useState(()=>window.location.hash.slice(1));
  useEffect(()=>{const change=()=>setPage(window.location.hash.slice(1));window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[]);
  const { user, loading } = useAuth();
  if(page==='privacy'||page==='creators')return <PublicPage page={page}/>;
  if (loading) return <main className="auth-page"><p className="eyebrow">Loading your workspace…</p></main>;
  if (!user) return <LoginPage />;

  return (
    <ProductivityProvider key={user.id} userId={user.id}>
      <AppLayout />
      <nav className="info-links" aria-label="About IDEA-ONE">{[['privacy','Privacy policy'],['creators','About the creators']].map(([id,label])=><a key={id} href={'#'+id} onClick={async e=>{e.preventDefault();if(await confirmLeavingEdits())window.location.hash=id;}}>{label}</a>)}</nav>
    </ProductivityProvider>
  );
}
