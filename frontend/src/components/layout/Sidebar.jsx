import { NAV_ITEMS } from '../../config/navigation';
export default function Sidebar({activeId,onNavigate,onClose}) {
 return <aside className="navigation-rail">{onClose && <button className="icon-button" onClick={onClose}>Close</button>}<nav aria-label="Workspace navigation">{NAV_ITEMS.map(({id,label})=><button key={id} aria-label={label} aria-current={id===activeId?'page':undefined} onClick={()=>onNavigate(id)}><span className="rail-tick"/><span className="rail-label">{label}</span></button>)}</nav></aside>;
}
