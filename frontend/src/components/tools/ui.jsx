import { Children, cloneElement, isValidElement } from 'react';
import SmoothSelect from './SmoothSelect';
import Icon from '../layout/Icon';

export function Spinner() {
  return <div className="flex justify-center py-12" role="status"><span className="spinner" aria-hidden="true" /><span className="sr-only">Loading…</span></div>;
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="paper-card empty-state" role="alert">
      <span className="empty-icon"><Icon name="repeat" size={24} /></span>
      <h2>Couldn’t load this space</h2>
      <p>{message || 'Try refreshing this view in a moment.'}</p>
      {onRetry && <Btn variant="ghost" onClick={onRetry}>Try again</Btn>}
    </div>
  );
}

export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="paper-card empty-state">
      <span className="empty-icon"><Icon name={icon} size={25} /></span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      {action}
    </div>
  );
}

export function Field({ label, children }) {
  return <label className="field-label"><span>{label}</span>{Children.map(children,child=>isValidElement(child)&&[Select,Input,Textarea].includes(child.type)?cloneElement(child,{'aria-label':child.props['aria-label']||label}):child)}</label>;
}

export function Input({ className = '', ...props }) {
  return <input className={`field ${className}`} {...props} />;
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`field ${className}`} {...props} />;
}

export function Select({children,value,onChange,className='',...props}) {
 const options=Children.toArray(children).map(child=>({value:child.props.value,label:child.props.children,disabled:child.props.disabled}));
 return <SmoothSelect {...props} role="combobox" label={props['aria-label']} className={className} value={value} options={options} onChange={next=>onChange?.({target:{value:String(next)},currentTarget:{value:String(next)}})}/>;
}

export function Btn({ variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={`btn btn-${variant} ${className}`} {...props} />;
}

export function Card({ className = '', ...props }) {
  return <div className={`paper-card ${className}`} {...props} />;
}
