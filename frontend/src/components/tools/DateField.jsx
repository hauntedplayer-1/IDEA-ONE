import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../layout/Icon';
export default function DateField({value,onChange,disabled,...props}) {
 const [open,setOpen]=useState(false),[month,setMonth]=useState(value.slice(0,7));
 const dialog=useRef(null),trigger=useRef(null);
 useEffect(()=>{const el=dialog.current;if(open)el?.showModal();return()=>{if(el?.open)el.close();};},[open]);
 const close=()=>{setOpen(false);trigger.current?.focus();};
 const [year,m]=month.split('-').map(Number);const days=new Date(year,m,0).getDate(),offset=new Date(year,m-1,1).getDay();
 const move=delta=>{const d=new Date(year,m-1+delta,1);setMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);};
 return <div className="date-field"><input {...props} className="field" type="date" value={value} disabled={disabled} onChange={onChange}/><button ref={trigger} type="button" className="calendar-trigger" aria-label="Open calendar" aria-expanded={open} disabled={disabled} onClick={()=>{setMonth(value.slice(0,7));setOpen(!open);}}><Icon name="calendar" size={17}/></button>{open&&createPortal(<dialog ref={dialog} className="calendar-dialog" aria-label="Calendar" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}><div className="calendar-panel" role="group" aria-label="Choose date" onKeyDown={e=>{if(e.key==='Escape')close();}}><header><button type="button" aria-label="Previous month" onClick={()=>move(-1)}>‹</button><span>{new Date(year,m-1,1).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</span><button type="button" aria-label="Next month" onClick={()=>move(1)}>›</button></header><div className="calendar-grid">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=><span key={day}>{day}</span>)}{Array.from({length:offset},(_,i)=><span key={'blank'+i}/>)}{Array.from({length:days},(_,i)=>{const date=`${month}-${String(i+1).padStart(2,'0')}`;return <button type="button" key={date} aria-label={date} aria-pressed={value===date} onClick={()=>{onChange({target:{value:date}});close();}}>{i+1}</button>;})}</div><button type="button" className="btn btn-ghost" onClick={close}>Close calendar</button></div></dialog>,document.body)}</div>;
}
