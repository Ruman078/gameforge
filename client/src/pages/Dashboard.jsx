import React,{useState,useEffect,useRef} from 'react';
import {Link,useNavigate,useLocation} from 'react-router-dom';
import { Plus, Upload, Search, LayoutGrid, List, Ellipsis } from 'lucide-react';
import { api, resolveAssetUrls } from '../lib/api.js';
import { Button, LinkButton, Feedback, BlankArt, Modal } from '../ui/Common.jsx';
import AppHeader from '../ui/AppHeader.jsx';
import TemplateCard from '../ui/TemplateCard.jsx';
import {templates,templateFor} from '../lib/catalog.js';
import Wizard from './Wizard.jsx';
const date=value=>value?new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'';
function LibraryLoading({restoring}){
 return <div className="library-loading" role="status" aria-busy="true" aria-label={restoring?'Restoring your project library':'Loading projects'}>
  <div className="library-loading-copy"><h2>{restoring?'Restoring your library':'Loading your projects'}</h2><p>Your saved projects, uploaded assets, and game previews will appear here as soon as your workspace is ready.</p></div>
  <div className="library-skeleton-grid" aria-hidden="true">{[0,1,2].map(item=><div className="library-skeleton-card" key={item}><div className="library-skeleton-art"/><div className="library-skeleton-copy"><i/><i/><i/></div></div>)}</div>
 </div>;
}
export default function Dashboard({user,sessionReady=true,initialProjects=null}){
 const [items,setItems]=useState(()=>initialProjects?.projects??null),[error,setError]=useState(()=>initialProjects?.error||''),[query,setQuery]=useState(''),[sort,setSort]=useState('recent'),[layout,setLayout]=useState('grid'),[menu,setMenu]=useState(''),[operation,setOperation]=useState(null),[busy,setBusy]=useState(false);
 const navigate=useNavigate(),loc=useLocation(),input=useRef(null),menuTrigger=useRef(null),menuList=useRef(null),returnFocusToCreate=useRef(false);const wizard=sessionReady&&loc.pathname.endsWith('/new');
 async function refresh(){try{setItems(await api.listProjects());}catch(e){setError(e.message);}}
 useEffect(()=>{if(initialProjects){if(initialProjects.projects)setItems(initialProjects.projects);setError(initialProjects.error||'');return;}if(sessionReady&&user)refresh();},[sessionReady,user?.id,initialProjects]);
 useEffect(()=>{if(wizard||!returnFocusToCreate.current)return;returnFocusToCreate.current=false;document.querySelector('[data-create-project]')?.focus();},[wizard]);
 useEffect(()=>{
  if(!menu)return;
  const close=e=>{if(!e.target.closest('.project-menu-wrap'))setMenu('');};
  const esc=e=>{if(e.key==='Escape'){e.preventDefault();setMenu('');menuTrigger.current?.focus();}};
  const focus=window.requestAnimationFrame(()=>menuList.current?.querySelector('[role="menuitem"]')?.focus());
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',esc);
  return()=>{window.cancelAnimationFrame(focus);document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',esc);};
 },[menu]);
 async function act(fn){if(busy)return;setBusy(true);setError('');try{await fn();setOperation(null);await refresh();}catch(e){setError(e.message);}finally{setBusy(false);setMenu('');}}
 async function imported(file){if(!file)return;await act(async()=>{const {importProject}=await import('../engine/export.js');const {document,files}=await importProject(file);const p=await api.importProject(document,files);navigate('/editor/'+p.id);});}
 function selectProjectAction(action,p){
  menuTrigger.current?.focus();
  setMenu('');
  if(action==='Open')navigate('/editor/'+p.id);
  else if(action==='Duplicate')act(()=>api.duplicateProject(p.id));
  else if(action==='Export project')act(async()=>{
   const {exportProject}=await import('../engine/export.js');
   const {document}=await api.getProject(p.id);
   const urls=await resolveAssetUrls(p.id,document);
   try{await exportProject(document,urls);}finally{Object.values(urls).forEach(URL.revokeObjectURL);}
  });
  else setOperation({action,p});
 }
 function closeWizard(){
  returnFocusToCreate.current=true;
  navigate('/projects');
 }
 const visible=(items||[]).filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='created'?new Date(b.createdAt)-new Date(a.createdAt):new Date(b.updatedAt)-new Date(a.updatedAt));
 return <div className="gf-site">
  <AppHeader user={user}/>
  <main className="site-main interior">
   <div className="section-bar">
    <div><div className="section-kicker"><span/>Your workspace</div><h1>Project library<span>.</span></h1><p>{user?`Welcome back, ${user.username}.`:'Restoring your workspace…'}</p></div>
    <div className="actions"><Button tone="secondary" disabled={busy} onClick={()=>input.current.click()}><Upload size={16}/>Import project</Button><LinkButton data-create-project="" to="/projects/new"><Plus size={17}/>Create project</LinkButton></div>
   </div>
   <input ref={input} type="file" accept=".gameforge,.zip" hidden onChange={e=>{imported(e.target.files[0]);e.target.value='';}}/>
   <Feedback error={error}/>
   <div className="project-filters">
    <label className="search-field"><Search size={16}/><input aria-label="Search projects" placeholder="Search projects…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <select aria-label="Sort projects" title="Sort projects" value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recently edited</option><option value="created">Newest created</option><option value="name">Name A–Z</option></select>
    <div className="view-switch">{[['grid',LayoutGrid,'Grid view'],['list',List,'List view']].map(([key,Icon,label])=><button key={key} type="button" title={label} aria-label={label} aria-pressed={layout===key} onClick={()=>setLayout(key)}><Icon size={16}/></button>)}</div>
   </div>
   {!sessionReady||items===null?(!error&&<LibraryLoading restoring={!sessionReady}/>):visible.length===0?
    <div className="empty-library"><div className="empty-art-stage" aria-hidden="true"><img src="/art/hero.png" alt="" width={30} height={42}/><img src="/art/coin.png" alt="" width={24} height={24}/><img src="/art/portal.png" alt="" width={30} height={46}/></div><h2>{query?'No matching projects':'Your first game starts here'}</h2><p>{query?'Try a different project name or clear your search filter.':'Create a fresh world from scratch, upload a .gameforge archive, or customize one of our playable starters.'}</p>{!query&&<div className="empty-library-actions"><LinkButton to="/projects/new"><Plus size={16}/>Create project</LinkButton><Link className="text-action" to="/templates">Start from a template</Link></div>}</div>:
    <div className={'project-cards '+layout}>{visible.map(project=>{
     const template=templateFor(project),menuId='project-menu-'+project.id;
     return <article key={project.id}>
      <Link className="project-art" to={'/editor/'+project.id}>{template?<img src={template.webp||template.image} alt="" width={960} height={540} loading="lazy" decoding="async"/>:<BlankArt width={project.width||1280} height={720}/>}</Link>
      <div className="project-data"><small><span className="project-status-dot" aria-hidden="true"/>{project.gameType||'2D game'}{project.isPublished?<span className="gf-published-badge">Published</span>:' · Draft'}</small><Link to={'/editor/'+project.id}><h3>{project.name}</h3></Link><p>Edited {date(project.updatedAt)}</p></div>
      <div className="project-menu-wrap" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMenu('');}}>
       <button ref={element=>{if(element&&menu===project.id)menuTrigger.current=element;}} className="gf-icon" type="button" title={'Actions for '+project.name} aria-label={'Actions for '+project.name} aria-haspopup="menu" aria-expanded={menu===project.id} aria-controls={menu===project.id ? menuId : undefined} onClick={event=>{menuTrigger.current=event.currentTarget;setMenu(menu===project.id?'':project.id);}}><Ellipsis size={18}/></button>
       {menu===project.id&&<div id={menuId} ref={menuList} className="project-menu" role="menu" aria-label={project.name+' actions'} onKeyDown={event=>{
        if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
        event.preventDefault();
        const buttons=[...event.currentTarget.querySelectorAll('[role="menuitem"]:enabled')],current=buttons.indexOf(document.activeElement);
        const index=event.key==='Home'?0:event.key==='End'?buttons.length-1:current<0?(event.key==='ArrowUp'?buttons.length-1:0):(current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
        buttons[index]?.focus();
       }}>{['Open','Rename','Duplicate','Export project','Delete',...(project.isPublished?['Unpublish']:[])].map(action=><button key={action} type="button" role="menuitem" className={['Delete','Unpublish'].includes(action)?'is-danger':''} disabled={busy} onClick={()=>selectProjectAction(action,project)}>{action}</button>)}</div>}
      </div>
     </article>;
    })}</div>}
   {sessionReady&&<><div className="section-bar dashboard-templates"><div><h2>Starter templates</h2><p>Open a playable world in the editor.</p></div><Link to="/templates" className="text-action">Browse library</Link></div>
   <div className="template-grid">{templates.map(template=><TemplateCard key={template.key} item={template}/>)}</div></>}
  </main>
  {wizard&&<Wizard onClose={closeWizard} existingNames={(items||[]).map(project=>project.name)}/>}
  {operation&&<Modal title={operation.action==='Unpublish'?'Unpublish game':operation.action+' project'} onClose={()=>setOperation(null)}>
   <form className="gf-form" onSubmit={event=>{
    event.preventDefault();
    const name=new FormData(event.currentTarget).get('name');
    act(async()=>{
     if(operation.action==='Delete')await api.deleteProject(operation.p.id);
     else if(operation.action==='Unpublish')await api.unpublishGame(operation.p.id);
     else{const data=await api.getProject(operation.p.id);await api.saveProject(data.id,{...data.document,name:name.trim()},data.revision);}
    });
   }}>
    {operation.action==='Delete'?<p>Permanently delete “{operation.p.name}” and its assets?</p>:operation.action==='Unpublish'?<p>Remove the public play link for “{operation.p.name}”? The game remains saved in your library.</p>:<label>Project name<input name="name" defaultValue={operation.p.name} required maxLength={100}/></label>}
    <Feedback error={error}/>
    <div className="dialog-actions"><Button tone="secondary" type="button" onClick={()=>setOperation(null)}>Cancel</Button><Button tone={['Delete','Unpublish'].includes(operation.action)?'danger':'primary'} disabled={busy}>{operation.action}</Button></div>
   </form>
  </Modal>}
 </div>;
}
