import React,{useState} from 'react';
import {Link,NavLink,useLocation} from 'react-router-dom';
import {Menu,X,ChevronRight,Component} from 'lucide-react';
import {Logo,LinkButton} from './Common.jsx';
export default function Header({user}) {
  const [open,setOpen]=useState(false),{pathname}=useLocation();
  return <header className="gf-header"><div className="gf-header-inner"><Logo/><i className="nav-divider"/><nav className={open?'show':''} aria-label="Main navigation">{[['/','Overview'],['/#features','Features'],['/templates','Templates'],['/guide','Documentation'],['/about','About']].map(([url,name])=><Link key={url} onClick={()=>setOpen(false)} className={(pathname===url?'active':'')} to={url}>{name}</Link>)}</nav><div className="nav-end">{user?<LinkButton to="/projects" tone="secondary"><Component size={16}/>My projects</LinkButton>:<><Link className="nav-sign" to="/signin">Sign in</Link><LinkButton to="/signup" className="nav-start">Get started <ChevronRight size={15}/></LinkButton></>}<button className="gf-icon mobile-menu" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={19}/>:<Menu size={19}/>}</button></div></div></header>;
}
