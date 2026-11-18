import { useEffect, useRef, useState } from 'react';
import { DEFAULT_NAV_ID, NAV_ITEMS } from '../../config/navigation';
import { confirmLeavingEdits } from '../../lib/pendingChanges';
import ContentPanel from './ContentPanel';
import Icon from './Icon';
import Sidebar from './Sidebar';
import VisualLayer from './VisualLayer';
import ScrollProgress from './ScrollProgress';
import ContactFooter from './ContactFooter';
import ThemeSwitcher from './ThemeSwitcher';
import { useFocusTimer } from '../metrics/useFocusTimer';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const [artifactId, setArtifactId] = useState(null);
  const [activeId, setActiveId] = useState(DEFAULT_NAV_ID);
  const [date, setDate] = useState(() => new Date());
  const mobileMenu = useRef(null);
  const profile = useRef(null);
  const main = useRef(null);
  const timer = useFocusTimer();
  const { user, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState('');

  const handleSignOut = async () => {
    if(!confirmLeavingEdits())return;
    setSignOutError('');
    try {
      await signOut();
    } catch {
      setSignOutError('Unable to sign out. Please try again.');
    }
  };
  const activeItem = NAV_ITEMS.find(({ id }) => id === activeId);

  useEffect(() => {
    const update = setInterval(() => setDate(new Date()), 60_000);
    const desktop = window.matchMedia('(min-width: 900px)');
    const closeOnDesktop = (event) => {
      if (event.matches) mobileMenu.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      clearInterval(update);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, []);

  const navigate = (id, savedId = null) => {
    if(id===activeId && (!savedId || savedId===artifactId)){mobileMenu.current?.close();profile.current?.close();return;}
    if((id!==activeId || (savedId && savedId!==artifactId)) && !confirmLeavingEdits())return;
    setArtifactId(typeof savedId === 'string' ? savedId : null);
    mobileMenu.current?.close();
    profile.current?.close();
    if (id === activeId) return;
    setActiveId(id);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  };

  return (
    <div className="app-shell">
      <VisualLayer />
      <ScrollProgress />
      <a href="#workspace" className="skip-link">Skip to workspace</a>
      <div className="desktop-nav">
        <Sidebar activeId={activeId} onNavigate={navigate} />
      </div>
      <dialog className="mobile-nav" ref={mobileMenu} aria-label="Workspace navigation"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <Sidebar activeId={activeId} onNavigate={navigate} onClose={() => mobileMenu.current.close()} />
      </dialog>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <button type="button" className="icon-button mobile-menu-button" aria-label="Open navigation"
              aria-haspopup="dialog" onClick={() => mobileMenu.current.showModal()}><Icon name="menu" /></button>
            <span>{activeItem.label}</span>
          </div>
          <div className="topbar-actions">
            {activeId !== 'dashboard' && (
              <button type="button" className="icon-button" aria-label="Open focus timer" title="Focus timer"
                onClick={() => navigate('dashboard')}><Icon name="timer" size={18} /></button>
            )}
            <time className="topbar-date" dateTime={date.toLocaleDateString('sv-SE')}>
              <Icon name="calendar" size={16} />
              {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </time>
            <ThemeSwitcher />
            <button type="button" className="profile-button" aria-label="Open workspace profile"
              aria-haspopup="dialog" onClick={() => profile.current.showModal()}>
              <Icon name="user" size={18} />
            </button>
          </div>
        </header>
        <main id="workspace" ref={main} tabIndex={-1} className="workspace">
          <ContentPanel artifactId={artifactId} activeItem={activeItem} date={date} onNavigate={navigate} timer={timer} />
        </main>
        <ContactFooter />
      </div>
      <dialog ref={profile} className="profile-dialog paper-card" aria-labelledby="profile-title"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="profile-inner">
          <div className="flex justify-between items-center gap-3">
            <div className="brand-mark"><Icon name="user" /></div>
            <button type="button" className="icon-button" aria-label="Close profile" onClick={() => profile.current.close()}>
              <Icon name="close" />
            </button>
          </div>
          <p className="eyebrow mt-5">Profile</p>
          <h2 id="profile-title">{user.user_metadata?.full_name || 'Personal workspace'}</h2>
          <p>{user.email}</p>
          <button type="button" className="btn btn-ghost mt-5" onClick={handleSignOut}>Sign out</button>
          {signOutError && <p className="form-error" role="alert">{signOutError}</p>}
          <button type="button" className="btn btn-ghost mt-5" onClick={() => navigate('dashboard')}>View dashboard <Icon name="arrow" size={16} /></button>
        </div>
      </dialog>
    </div>
  );
}
