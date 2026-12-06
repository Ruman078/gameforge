import React, {useEffect, useId, useRef, useState} from 'react';
import {ChevronDown,X} from 'lucide-react';
export function Tool({icon:Icon,label,active=false,children,...props}) {return <button type="button" title={label} data-tooltip={label} aria-label={label} aria-pressed={active || undefined} className={'gf-tool '+(active?'is-active':'')} {...props}>{Icon&&<Icon size={15} strokeWidth={1.7}/ >}{children}</button>}
export function Menu({label,icon:Icon,items,align='',className='',children}) {
 const [open,setOpen]=useState(false);
 const ref=useRef(null),trigger=useRef(null),list=useRef(null);
 const menuId=useId();
 const focusItem=last=>window.requestAnimationFrame(()=>{
  const buttons=[...(list.current?.querySelectorAll('button[role="menuitem"]:enabled')||[])];
  (last?buttons.at(-1):buttons[0])?.focus();
 });
 useEffect(()=>{
  if(!open)return;
  const close=e=>{if(!ref.current?.contains(e.target))setOpen(false)};
  const escape=e=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);trigger.current?.focus()}};
  document.addEventListener('pointerdown',close);
  document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)};
 },[open]);
 function moveInMenu(event){
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  event.preventDefault();
  if(!open){setOpen(true);focusItem(event.key==='ArrowUp');return;}
  const buttons=[...(list.current?.querySelectorAll('button[role="menuitem"]:enabled')||[])];
  const current=buttons.indexOf(document.activeElement);
  const next=current<0?(event.key==='ArrowUp'?buttons.length-1:0):(current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
  buttons[next]?.focus();
 }
 return <div className={'gf-menu '+className} ref={ref} onBlur={event=>{if(!ref.current?.contains(event.relatedTarget))setOpen(false)}}>
  <button ref={trigger} type="button" title={label} aria-label={label} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? menuId : undefined} onKeyDown={moveInMenu} onClick={()=>{const next=!open;setOpen(next);if(next)focusItem(false)}}>{Icon&&<Icon size={15}/ >}{children||label}<ChevronDown size={11}/></button>
  {open&&<div id={menuId} ref={list} role="menu" aria-label={label} className={'gf-menulist '+align} onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();setOpen(false);trigger.current?.focus();return;}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   event.preventDefault();
   const buttons=[...event.currentTarget.querySelectorAll('button[role="menuitem"]:enabled')];
   const current=buttons.indexOf(document.activeElement);
   const index=event.key==='Home'?0:event.key==='End'?buttons.length-1:current<0?(event.key==='ArrowUp'?buttons.length-1:0):(current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
   buttons[index]?.focus();
  }}>
   {items.map((item,index)=>item==='-'?<hr key={index}/>:<button key={index} type="button" role="menuitem" disabled={item.disabled} onClick={()=>{setOpen(false);trigger.current?.focus();item.action()}}>{item.icon&&<item.icon size={14}/ >}<span>{item.label}</span>{item.key&&<kbd>{item.key}</kbd>}</button>)}
  </div>}
 </div>
}
export function Dialog({title,onClose,children,wide=false}) {
 const ref=useRef(null),returnFocus=useRef(null);if(returnFocus.current===null&&typeof document!=='undefined')returnFocus.current=document.activeElement;
 useEffect(()=>{const el=ref.current;const prev=returnFocus.current;el.showModal();el.querySelector('[data-autofocus]')?.focus();return()=>{if(el.open)el.close();prev?.focus?.()}},[]);
 return <dialog ref={ref} className={'gf-dialog '+(wide?'wide':'')} aria-label={title} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="gf-dialoginner"><header><h2>{title}</h2><Tool label="Close dialog" icon={X} onClick={onClose}/></header>{children}</div></dialog>
}
export function Field({label,children}){
 const control=React.isValidElement(children)&&['input','textarea','select'].includes(children.type)
   ? React.cloneElement(children,{'aria-label':children.props['aria-label']||label}) : children;
 return <label className="gf-field"><span>{label}</span>{control}</label>;
}
export function NumberField({label,value,onChange,min,max,step='any'}) {
 const [draft,setDraft]=useState(String(value??0)),[editing,setEditing]=useState(false);useEffect(()=>setDraft(String(value??0)),[value]);
 return <Field label={label}><input aria-label={label} type="number" step={step} min={min} max={max} value={editing?draft:String(value??0)} onFocus={()=>{setDraft(String(value??0));setEditing(true)}} onChange={e=>{setDraft(e.target.value);if(e.target.value!=='' && e.target.validity.valid && Number.isFinite(Number(e.target.value)))onChange(Number(e.target.value))}} onBlur={()=>{setEditing(false);setDraft(String(value??0))}}/></Field>
}
export function Prompt({title,label,initial='',confirm='Save',onSubmit,onClose}) {
 const [value,setValue]=useState(initial);return <Dialog title={title} onClose={onClose}><form onSubmit={e=>{e.preventDefault();if(value.trim()){onSubmit(value.trim());onClose()}}}><Field label={label}><input autoFocus data-autofocus value={value} maxLength={120} required onChange={e=>setValue(e.target.value)}/></Field><footer><button type="button" onClick={onClose}>Cancel</button><button className="gf-primary">{confirm}</button></footer></form></Dialog>
}

