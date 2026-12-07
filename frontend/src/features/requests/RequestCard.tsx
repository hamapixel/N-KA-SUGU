import {CalendarDays,MapPin,Package,CheckCircle2,XCircle,Tag} from 'lucide-react';
import {categories} from '../home/categories';
import {statusLabels,units,type ProductRequest} from './requestApi';

export default function RequestCard({item,inbox,busy,onAction,onOffers}:{item:ProductRequest;inbox:boolean;busy:boolean;onAction:(item:ProductRequest,action:'close'|'cancel')=>void;onOffers:(id:number)=>void}){
  const category=categories.find(c=>c.id===item.category);
  const Icon=category?.Icon||Package;
  return <article className="request-card">
    <div className="request-card-head"><span className={`category category--${item.category} request-category`}><span className="category-icon"><Icon size={22}/></span></span><div className="request-card-title"><small>{category?.name||item.category}</small><h3>{item.title}</h3></div><span className={`status-chip request-status-${item.status}`}>{statusLabels[item.status]}</span></div>
    <div className="request-details"><span><Package size={16}/>{item.quantity.toLocaleString('fr-FR')} {units[item.unit]||item.unit}</span><span><MapPin size={16}/>{[item.city,item.district].filter(Boolean).join(' · ')}</span><span><CalendarDays size={16}/> {new Date(item.created_at).toLocaleDateString('fr-FR',{timeZone:'Africa/Bamako'})}</span></div>
    {item.description&&<p className="request-description">{item.description}</p>}
    <button className="primary-action" disabled={busy} onClick={()=>onOffers(item.id)}><Tag size={17}/> {inbox?'Voir / proposer une offre':'Voir les offres'}</button>
    {!inbox&&item.status==='open'&&<div className="request-actions"><button className="secondary-action" disabled={busy} onClick={()=>onAction(item,'close')}><CheckCircle2 size={17}/> Terminer</button><button className="danger-action" disabled={busy} onClick={()=>onAction(item,'cancel')}><XCircle size={17}/> Annuler</button></div>}
  </article>;
}
