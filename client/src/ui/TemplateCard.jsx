import React from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight,Gamepad2} from 'lucide-react';
export default function TemplateCard({item}) {
  return <Link to={'/editor/demo/'+item.key} className="template-card" style={{'--card-accent':item.color}}><div className="template-art" style={{backgroundImage:'url('+item.background+')'}}><img src={item.image} alt={item.title+' game scene'} onError={e=>{e.currentTarget.style.display='none';}}/><span className="genre-tag"><span/>{item.genre}</span></div><div className="template-info"><div><h3>{item.title}</h3><p>{item.description}</p></div><span className="template-open"><ChevronRight size={19}/></span></div></Link>;
}
