import {useCallback,useEffect,useRef,useState} from 'react';

export function usePersistence({store,projectId,initialRevision,api,onSaved,onError}){
 const revision=useRef(initialRevision), saved=useRef(0),flight=useRef(null),conflict=useRef(false),mounted=useRef(true);
 const callbacks=useRef({onSaved,onError});callbacks.current={onSaved,onError};
 const [status,setStatus]=useState(projectId?'Saved':'In memory');
 const report=useCallback(s=>{if(mounted.current)setStatus(s)},[]);
 const flush=useCallback(async()=>{
  if(!projectId)return false;
  if(conflict.current){report('Save conflict');return false}
  if(flight.current)return flight.current;
  flight.current=(async()=>{
   while(saved.current!==store.getState().serial){
    const {doc,serial}=store.getState();report('Saving…');
    try{const res=await api.saveProject(projectId,doc,revision.current);revision.current=res.revision;saved.current=serial;callbacks.current.onSaved?.(res)}catch(error){conflict.current=error.status===409;report(conflict.current?'Save conflict':'Save failed');callbacks.current.onError?.(conflict.current?'Another editor saved this project. Export a project copy before reloading.':error.message);return false}
   }
   report('Saved');return true
  })().finally(()=>{flight.current=null});
  return flight.current;
 },[store,projectId,api,report]);
 useEffect(()=>{mounted.current=true;let timer;
  const unsubscribe=store.subscribe((s,old)=>{if(s.serial===old.serial)return;clearTimeout(timer);report(projectId?(conflict.current?'Save conflict':'Unsaved'):'In memory');if(projectId&&!conflict.current)timer=setTimeout(flush,1150)});
  const retryOnline=()=>{if(projectId&&!conflict.current&&saved.current!==store.getState().serial)flush()};
  const before=e=>{if(saved.current!==store.getState().serial){e.preventDefault();e.returnValue=''}};
  window.addEventListener('online',retryOnline);
  window.addEventListener('beforeunload',before);return()=>{mounted.current=false;clearTimeout(timer);unsubscribe();window.removeEventListener('online',retryOnline);window.removeEventListener('beforeunload',before)}
 },[store,projectId,flush,report]);
 function adopt(snapshot){
  revision.current=snapshot.revision;conflict.current=false;
  const state=store.getState(),doc=snapshot.document;
  store.setState({doc,sceneId:doc.startupSceneId||doc.scenes[0].id,selected:[],past:[...state.past.slice(-64),state.doc],future:[],serial:state.serial+1,lastAction:'Restored version'});
  saved.current=store.getState().serial;report('Saved');callbacks.current.onSaved?.(snapshot);
 }
 return {status,flush,revision:()=>revision.current,adopt,isDirty:()=>saved.current!==store.getState().serial};
}

