import React,{useEffect,useRef} from 'react';

const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()||'';
let googleLibrary;
function loadGoogleIdentity(){
  if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
  if(!googleLibrary)googleLibrary=new Promise((resolve,reject)=>{
    const script=document.querySelector('script[data-gameforge-google]')||document.createElement('script');
    const loaded=()=>window.google?.accounts?.id?resolve(window.google.accounts.id):reject(new Error('Google sign-in could not load.'));
    if(script.dataset.loaded==='true'){loaded();return;}
    script.addEventListener('load',()=>{script.dataset.loaded='true';loaded();},{once:true});
    script.addEventListener('error',()=>reject(new Error('Google sign-in could not load.')),{once:true});
    if(!script.src){script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;script.dataset.gameforgeGoogle='true';document.head.appendChild(script);}
  });
  return googleLibrary;
}

export default function GoogleSignIn({onCredential,onError,disabled=false}){
  const mount=useRef(null),callback=useRef(onCredential),fail=useRef(onError);
  callback.current=onCredential;fail.current=onError;
  useEffect(()=>{
    if(!clientId||!mount.current)return;
    let active=true;
    loadGoogleIdentity().then(identity=>{
      if(!active||!mount.current)return;
      identity.initialize({client_id:clientId,auto_select:false,callback:response=>{
        if(response?.credential)callback.current?.(response.credential);
        else fail.current?.('Google did not return a sign-in credential.');
      }});
      identity.renderButton(mount.current,{type:'standard',theme:'outline',size:'large',shape:'rectangular',text:'continue_with',logo_alignment:'left',width:Math.min(360,mount.current.clientWidth||360)});
    }).catch(error=>{if(active)fail.current?.(error.message);});
    return()=>{active=false;if(mount.current)mount.current.replaceChildren();};
  },[]);
  if(!clientId)return <div className="gf-google-setup" role="status"><span>Google sign-in needs setup</span><a href="https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid" target="_blank" rel="noreferrer">Create a Web client ID</a></div>;
  return <div className={'gf-google-button'+(disabled?' is-disabled':'')} aria-busy={disabled}><div ref={mount}/>{disabled&&<span className="gf-google-wait" aria-hidden="true"/>}</div>;
}
