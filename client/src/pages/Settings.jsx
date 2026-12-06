import React,{useState,useEffect} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import AppHeader from '../ui/AppHeader.jsx';
import {api} from '../lib/api.js';
import {Button,Feedback,Modal} from '../ui/Common.jsx';
import {applyTheme} from '../lib/theme.js';

export default function Settings({user}){
 const [prefs,setPrefs]=useState(null),[error,setError]=useState(''),[info,setInfo]=useState(''),[del,setDel]=useState(false),[busy,setBusy]=useState(false),navigate=useNavigate();
 useEffect(()=>{api.getPrefs().then(setPrefs).catch(e=>setError(e.message));},[]);
 async function run(fn){if(busy)return;setError('');setInfo('');setBusy(true);try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function saveAppearance(e){
  e.preventDefault();await run(async()=>{const saved=await api.setPrefs({theme:prefs.theme||'dark',accent:prefs.accent||'#aa83ff'});setPrefs(saved);applyTheme(saved);setInfo('Appearance saved.');});
 }
 async function savePassword(e){
  e.preventDefault();const form=e.currentTarget,data=new FormData(form);
  await run(async()=>{await api.changePassword(data.get('current'),data.get('next'));form.reset();setInfo('Password updated.');});
 }
 async function deleteAccount(e){
  e.preventDefault();const data=new FormData(e.currentTarget);
  await run(async()=>{await api.deleteAccount(data.get('password')||'');applyTheme();navigate('/');});
 }
 return <div className="gf-site"><AppHeader user={user}/><main className="site-main interior settings-page">
  <Link to="/projects" className="back-text">‹ Project library</Link><h1>Account settings<span>.</span></h1><p>{user.username} · {user.email}</p>
  <Feedback error={error}/>{info&&<p role="status" className="gf-success">{info}</p>}
  <section><h2>Appearance</h2>{prefs&&<form className="gf-form" onSubmit={saveAppearance}><div className="form-cols">
   <label>Theme<select value={prefs.theme||'dark'} onChange={e=>setPrefs({...prefs,theme:e.target.value})}><option value="dark">Dark</option><option value="light">Light</option><option value="contrast">High contrast</option></select></label>
   <label>Accent color<input type="color" value={prefs.accent||'#aa83ff'} onChange={e=>setPrefs({...prefs,accent:e.target.value})}/></label>
  </div><Button disabled={busy}>Save appearance</Button></form>}</section>
  <section><h2>Change password</h2>{!user.hasPassword&&<p>You currently use Google sign-in. Leave the current password blank to add a password too.</p>}
   <form className="gf-form" onSubmit={savePassword}><label>Current password<input name="current" autoComplete="current-password" type="password" required={!!user.hasPassword}/></label>
    <label>New password<input name="next" autoComplete="new-password" type="password" minLength={8} maxLength={72} required/></label><Button tone="secondary" disabled={busy}>Update password</Button></form>
  </section>
  <section><h2>Delete account</h2><p>Deletes your account, projects, versions, and uploaded assets.</p><Button tone="danger" onClick={()=>{setError('');setDel(true);}}>Delete account</Button></section>
 </main>
 {del&&<Modal title="Permanently delete account" onClose={()=>setDel(false)}><form className="gf-form" onSubmit={deleteAccount}>
  <p>{user.hasPassword?'Enter your password to delete your account and all saved projects.':'Delete your account and all saved projects? This cannot be undone.'}</p>
  {user.hasPassword&&<label>Password<input required name="password" type="password" autoComplete="current-password"/></label>}
  <Feedback error={error}/><div className="dialog-actions"><Button tone="secondary" type="button" onClick={()=>setDel(false)}>Cancel</Button><Button tone="danger" disabled={busy}>Delete permanently</Button></div>
 </form></Modal>}</div>;
}
