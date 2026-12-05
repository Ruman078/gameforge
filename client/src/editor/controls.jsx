import React, {useEffect, useRef, useState} from 'react';
import {ChevronDown,X} from 'lucide-react';
export function Tool({icon:Icon,label,active=false,children,...props}) {return <button type="button" title={label} data-tooltip={label} aria-label={label} aria-pressed={active || undefined} className={'gf-tool '+(active?'is-active':'')} {...props}>{Icon&&<Icon size={15} strokeWidth={1.7}/ >}{children}</button>}
export function Menu({label,icon:Icon,items,align='',className='',children}) {
 const [open,setOpen]=useState(false);const ref=useRef(null); const trigger=useRef(null);
 useEffect(()=>{if(!open)return;const close=e=>{if(!ref.current?.contains(e.target))setOpen(false)};const escape=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}},[open]);
 return <div className={'gf-menu '+className} ref={ref}><button ref={trigger} title={label} aria-label={label} aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen(!open)}>{Icon&&<Icon size={15}/ >}{children||label}<ChevronDown size={11}/></button>{open&&<div role="menu" className={'gf-menulist '+align} onKeyDown={e=>{const keys=['ArrowDown','ArrowUp','Home','End'];if(!keys.includes(e.key))return;e.preventDefault();const bs=[...e.currentTarget.querySelectorAll('button:enabled')];let i=bs.indexOf(document.activeElement);i=e.key==='Home'?0:e.key==='End'?bs.length-1:(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;bs[i]?.focus();}}>{items.map((item,i)=>item==='-'?<hr key={i}/>:<button key={i} role="menuitem" disabled={item.disabled} onClick={()=>{setOpen(false);item.action()}}>{item.icon&&<item.icon size={14}/ >}<span>{item.label}</span>{item.key&&<kbd>{item.key}</kbd>}</button>)}</div>}</div>
}
export function Dialog({title,onClose,children,wide=false}) {
 const ref=useRef(null); useEffect(()=>{const el=ref.current;const prev=document.activeElement;el.showModal();return()=>{el.close();prev?.focus?.()}},[]);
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
 const [value,setValue]=useState(initial);return <Dialog title={title} onClose={onClose}><form onSubmit={e=>{e.preventDefault();if(value.trim()){onSubmit(value.trim());onClose()}}}><Field label={label}><input autoFocus value={value} maxLength={120} required onChange={e=>setValue(e.target.value)}/></Field><footer><button type="button" onClick={onClose}>Cancel</button><button className="gf-primary">{confirm}</button></footer></form></Dialog>
}

