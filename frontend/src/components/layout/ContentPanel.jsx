import { Suspense, lazy, useEffect } from 'react';
import { NAV_ITEMS } from '../../config/navigation';
import { useProductivity } from '../../context/ProductivityContext';
import { FocusTimer, MetricsPanel } from '../metrics';
import { Spinner } from '../tools/ui';
import Icon from './Icon';
import TimeBlocker from '../tools/TimeBlocker';
import Pinboard from '../tools/Pinboard';
import MindMaps from '../tools/MindMaps';
import Flashcards from '../tools/Flashcards';
import PdfSpace from '../tools/PdfSpace';
import ToolErrorBoundary from '../tools/ToolErrorBoundary';

const TOOLS = {
  kanban: lazy(() => import('../tools/KanbanBoard')),
  diary: lazy(() => import('../tools/DiaryEditor')),
  pinboard: Pinboard,
  'mind-maps': MindMaps,
  flashcards: Flashcards,
};

const QUICK_ACTIONS = [
  { id: 'kanban', title: 'Open Kanban', description: 'See what’s next on your board.' },
  { id: 'diary', title: 'Write a reflection', description: 'Capture what you learned.' },
];

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 420 262" aria-hidden="true">
      <defs>
        <pattern id="hero-grid" width="17" height="17" patternUnits="userSpaceOnUse">
          <path d="M17 0H0v17" fill="none" stroke="currentColor" strokeOpacity=".12" />
        </pattern>
      </defs>
      <circle cx="253" cy="135" r="111" fill="currentColor" fillOpacity=".045" />
      <circle cx="253" cy="135" r="111" fill="url(#hero-grid)" />
      <circle cx="253" cy="135" r="126" fill="none" stroke="currentColor" strokeOpacity=".24" strokeDasharray="2 6" />
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M134 198c27 21 150 35 208 0M164 193c25 15 120 24 153 0" />
        <path d="M175 120h133v24c0 32-21 57-54 57h-25c-32 0-54-25-54-57z" fill="var(--hero-paper)" />
        <ellipse cx="241.5" cy="120" rx="66.5" ry="17" fill="var(--hero-paper)" />
        <path d="M182 127c21-13 97-14 119 0" strokeOpacity=".7" />
        <path d="M308 132h14a19 19 0 0 1 0 38h-21m7-31h14a12 12 0 0 1 0 24h-17" />
        <path d="M192 147c0 20 13 36 30 42M225 94c20-12-7-23 3-36m20 33c-18-14 9-24 0-41m21 46c16-9-3-19 3-29" strokeOpacity=".68" />
        <path d="M153 82v18m-9-9h18m176-24v14m-7-7h14m20 112v12m-6-6h12M105 145v10m-5-5h10" strokeOpacity=".7" />
      </g>
    </svg>
  );
}

function DashboardView({ date, onNavigate, timer }) {
  const { refreshTaskCounts } = useProductivity();

  useEffect(() => {
    refreshTaskCounts();
  }, [refreshTaskCounts]);

  return (
    <div className="dashboard">
      <header className="dashboard-hero enter-item">
        <HeroArt />
        <div className="hero-content">
          <p className="eyebrow hero-date">
            <span /> <time dateTime={date.toLocaleDateString('sv-SE')}>{date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</time>
          </p>
          <h1>Make room<br />for <em>focus.</em></h1>
          <p>Welcome to your study space. What’s one thing worth your attention today?</p>
        </div>
      </header>

      <MetricsPanel />

      <div className="dashboard-grid">
        <FocusTimer timer={timer} />
        <aside className="paper-card quick-card enter-item" aria-labelledby="quick-title">
          <p className="eyebrow">A place to start</p>
          <h2 id="quick-title">Quick actions</h2>
          <div className="quick-list">
            {QUICK_ACTIONS.map(({ id, title, description }) => (
              <button type="button" key={id} onClick={() => onNavigate(id)} className="quick-action">
                <span className="metric-icon tone-coffee"><Icon name={NAV_ITEMS.find((item) => item.id === id).icon} size={19} /></span>
                <span className="quick-copy"><strong>{title}</strong><span>{description}</span></span>
                <Icon name="external" size={17} />
              </button>
            ))}
          </div>
        </aside>
      </div>
      <section className="paper-card schedule-dashboard"><p className="eyebrow">Today</p><h2>Schedule</h2><TimeBlocker /></section>
    </div>
  );
}

export default function ContentPanel({ activeItem, date, onNavigate, timer, artifactId }) {

  const Tool = TOOLS[activeItem.id];

  return (
    <>
    <div hidden={activeItem.id !== 'pdf-space'}><ToolErrorBoundary><PdfSpace onNavigate={onNavigate} /></ToolErrorBoundary></div>
    {activeItem.id === 'dashboard' ? <DashboardView date={date} onNavigate={onNavigate} timer={timer} /> : activeItem.id !== 'pdf-space' && <div className="tool-page enter-item">
      <header className="tool-heading">
        <p className="eyebrow"><Icon name={activeItem.icon} size={18} /> Study workspace</p>
        <h1>{activeItem.label}</h1>
        <p>{activeItem.description}</p>
      </header>
      {Tool && <ToolErrorBoundary key={activeItem.id}><Suspense fallback={<Spinner />}><Tool key={`${activeItem.id}:${artifactId || ''}`} artifactId={artifactId} onNavigate={onNavigate} /></Suspense></ToolErrorBoundary>}
    </div>}
    </>
  );
}
