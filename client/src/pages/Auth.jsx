import React,{useState} from 'react';
import {motion,useReducedMotion} from 'framer-motion';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Gamepad2,Eye,EyeOff} from 'lucide-react';
import {api} from '../lib/api.js';
import {Button,Feedback,Logo} from '../ui/Common.jsx';
import GoogleSignIn from '../ui/GoogleSignIn.jsx';

export default function Auth({mode,onAuthenticated,hasDraft}){
 const register=mode==='signup',navigate=useNavigate(),here=useLocation();
 const [visible,setVisible]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),reduce=useReducedMotion();
 async function complete(){const destination=await onAuthenticated();navigate(destination || here.state?.from || '/projects',{replace:true});}
 async function submit(e){e.preventDefault();if(busy)return;setBusy(true);setError('');const f=new FormData(e.currentTarget);
  try {if(register)await api.register(f.get('username').trim(),f.get('email').trim(),f.get('password'));else await api.login(f.get('email').trim(),f.get('password'));
   await complete();
  }catch(err){setError(err.message);}finally{setBusy(false);}}
 async function signInGoogle(credential){if(busy)return;setBusy(true);setError('');try{await api.googleSignIn(credential);await complete();}catch(err){setError(err.message);}finally{setBusy(false);}}
 return <main className="auth-page"><div className="auth-formside"><Logo/><motion.section key={mode} initial={reduce?false:{opacity:0,x:register?18:-18,filter:'blur(3px)'}} animate={{opacity:1,x:0,filter:'blur(0px)'}} transition={{duration:.22,ease:[.22,.72,.2,1]}}><Link className="back-text" to="/">‹ Back to GameForge</Link><h1>{register?'Create your account':'Welcome back'}</h1><p>{hasDraft?'Sign in to save your open world to your project library.':register?'Start building your first world in GameForge.':'Sign in to open your game projects.'}</p><GoogleSignIn onCredential={signInGoogle} onError={setError} disabled={busy}/><div className="gf-auth-separator"><span>or use your email</span></div><form className="gf-form" onSubmit={submit}>{register&&<label>Username<input name="username" autoComplete="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9_]+" title="Use letters, numbers, or underscores." placeholder="Your username"/></label>}<label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>Password<div className="password-field"><input name="password" type={visible?'text':'password'} minLength={register?8:1} maxLength={72} autoComplete={register?'new-password':'current-password'} required placeholder={register?'At least 8 characters':'Enter your password'}/><button type="button" className="gf-icon" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label><Feedback error={error}/><Button disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'}</Button></form><p className="auth-switch">{register?'Already have an account?':'New to GameForge?'} <Link state={here.state} to={register?'/signin':'/signup'}>{register?'Sign in':'Create an account'}</Link></p></motion.section></div><aside className="auth-art"><div><Gamepad2 size={24}/><h2>Mosslight Hollow</h2><Link to="/editor/demo/platformer">Explore this playable template</Link></div></aside></main>;
}
