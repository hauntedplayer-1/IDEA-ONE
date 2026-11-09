import { NAV_ITEMS } from '../../config/navigation';
import Icon from './Icon';

export default function Sidebar({ activeId, onNavigate, onClose }) {
  const activeIndex = NAV_ITEMS.findIndex(({ id }) => id === activeId);

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Icon name="cup" size={21} /></div>
        <div>
          <p className="brand-name">Idea-One</p>
          <p className="eyebrow">Study workspace</p>
        </div>
        {onClose && <button type="button" className="icon-button ml-auto" aria-label="Close navigation" onClick={onClose}><Icon name="close" /></button>}
      </div>
      <nav aria-label="Workspace navigation" className="sidebar-nav">
        <p className="eyebrow nav-label">Workspace</p>
        <ul className="nav-list">
          <li className="nav-indicator" aria-hidden="true" style={{ '--active-index': activeIndex }} />
          {NAV_ITEMS.map(({ id, label, icon }) => (
            <li key={id}>
              <button type="button" onClick={() => onNavigate(id)}
                aria-current={id === activeId ? 'page' : undefined} className="nav-link">
                <Icon name={icon} size={18} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <footer className="sidebar-footer">
        <Icon name="spark" size={18} />
        <span>A little progress<br />goes a long way.</span>
      </footer>
    </aside>
  );
}
