import React,{useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {Link} from 'react-router-dom';
import {X, LoaderCircle, Layers3} from 'lucide-react';

export function Logo(){return <Link className="gf-logo" to="/" aria-label="GameForge home"><img src="/favicon.svg" alt=""/><span>GameForge</span></Link>;}
export function Button({children,tone='primary',className='',...props}){return <button className={'gf-button '+tone+' '+className} {...props}>{children}</button>;}
export function LinkButton({children,tone='primary',className='',...props}){return <Link className={'gf-button '+tone+' '+className} {...props}>{children}</Link>;}
export function Loading({children='Opening workspace…'}){return <div role="status" className="gf-loading"><LoaderCircle size={20} className="gf-spin"/>{children}</div>;}
export function Feedback({error}){return error?<div className="gf-error" role="alert">{String(error.message || error)}</div>:null;}
export function BlankArt(){return <div className="blank-art"><Layers3 size={36}/></div>;}
export function Modal({title,children,onClose,className=''}) {
  const ref=useRef(null), closeRef=useRef(onClose);closeRef.current=onClose;
  useEffect(()=>{
    const el=ref.current,previous=document.activeElement;
    el.showModal();
    const cancel=event=>{event.preventDefault();closeRef.current?.();};
    el.addEventListener('cancel',cancel);
    return ()=>{el.removeEventListener('cancel',cancel);el.close();previous?.focus();};
  },[]);
  return createPortal(<dialog ref={ref} className={'gf-modal '+className} aria-label={title} onClick={e=>{if(e.target===ref.current){const r=ref.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose?.();}}}><div className="modal-header"><h2>{title}</h2><button type="button" className="gf-icon" aria-label="Close dialog" onClick={onClose}><X size={19}/></button></div>{children}</dialog>,document.body);
}
