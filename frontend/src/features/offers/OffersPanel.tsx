import {useEffect,useState} from 'react';
import {ArrowLeft,RefreshCw,Package,MapPin,Tag} from 'lucide-react';
import {units,statusLabels} from '../requests/requestApi';
import {offerApi,type OfferDetail} from './offerApi';
import OfferCard from './OfferCard';
import OfferForm from './OfferForm';
import './Offers.css';

export default function OffersPanel({id,inbox,onBack}:{id:number;inbox:boolean;onBack:()=>void}){
  const [detail,setDetail]=useState<OfferDetail|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [reload,setReload]=useState(0);
  const [sort,setSort]=useState('price');
  const [editing,setEditing]=useState(false);
  const [confirm,setConfirm]=useState<{data:object;label:string}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');
    offerApi.detail(id,controller.signal).then(value=>{if(!controller.signal.aborted)setDetail(value);}).catch(err=>{if(!controller.signal.aborted){setDetail(null);setError(err instanceof Error?err.message:'Chargement impossible.');}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[id,reload]);
  async function submit(){
    if(!confirm||busy)return;
    setBusy(true);setError('');setMessage('');
    try{await offerApi.change(id,confirm.data);setConfirm(null);setEditing(false);setMessage('Offre mise à jour.');setReload(v=>v+1);}
    catch(err){setError(err instanceof Error?err.message:'Action impossible.');setConfirm(null);}
    finally{setBusy(false);}
  }
  const request=detail?.request;
  const own=detail?.offers[0];
  const canEdit=!!request&&request.status==='open'&&(!own||own.actionable&&['offered','countered','withdrawn'].includes(own.status));
  const sorted=detail?[...detail.offers].sort((a,b)=>sort==='recent'?Date.parse(b.updated_at)-Date.parse(a.updated_at):sort==='availability'?Number(a.availability!=='available')-Number(b.availability!=='available')||a.total-b.total:a.total-b.total):[];
  const action=(data:object,label:string)=>{setError('');setMessage('');setConfirm({data,label});};
  return <section className="offers-panel">
    <div className="offer-toolbar"><button className="text-action offer-back" disabled={busy} onClick={onBack}><ArrowLeft size={19}/> Demandes</button><button className="icon-button" disabled={busy||loading||!!confirm} onClick={()=>setReload(v=>v+1)} aria-label="Actualiser les offres"><RefreshCw size={19}/></button></div>
    {error&&<p className="account-error" role="alert">{error}</p>}
    {message&&<p className="account-success" role="status">{message}</p>}
    {loading?<p role="status" className="request-help">Chargement…</p>:request&&detail?<>
      <section className="merchant-card offer-request-summary"><div className="offer-toolbar"><h2>{request.title}</h2><span className="status-chip">{statusLabels[request.status]}</span></div><div className="request-details"><span><Package size={16}/>{request.quantity.toLocaleString('fr-FR')} {units[request.unit]||request.unit}</span><span><MapPin size={16}/>{[request.city,request.district].filter(Boolean).join(' · ')}</span></div>{request.description&&<p className="request-description">{request.description}</p>}</section>
      {confirm&&<section className="merchant-card" aria-label="Confirmation"><h2>Confirmation</h2><p className="request-description">{confirm.label}</p><div className="request-actions"><button className="primary-action" disabled={busy} onClick={()=>void submit()}>Confirmer</button><button className="secondary-action" disabled={busy} onClick={()=>setConfirm(null)}>Annuler</button></div></section>}
      {inbox?<>{own&&<OfferCard key={own.version} offer={own} quantity={request.quantity} inbox busy={busy||!!confirm} onAction={action}/>}
        {canEdit&&own&&!editing&&<button className="primary-action" disabled={busy||!!confirm} onClick={()=>setEditing(true)}>Modifier mon offre</button>}
        {canEdit&&(!own||editing)&&<OfferForm key={own?.version||0} offer={own} quantity={request.quantity} busy={busy||!!confirm} onAction={action}/>}
      </>:<>
        <div className="offer-toolbar"><h2>{sorted.length} offre{sorted.length!==1?'s':''}</h2><select className="auth-input offer-sort" aria-label="Trier les offres" value={sort} onChange={e=>setSort(e.target.value)}><option value="price">Prix croissant</option><option value="availability">Disponibilité</option><option value="recent">Plus récentes</option></select></div>
        {sorted.length===0?<div className="merchant-card request-empty"><Tag size={32}/><h2>Aucune offre pour le moment</h2></div>:<div className="offer-grid">{sorted.map(offer=><OfferCard key={offer.id+':'+offer.version} offer={offer} quantity={request.quantity} inbox={false} busy={busy||!!confirm} onAction={action}/>)}</div>}
      </>}
    </>:<button className="secondary-action" onClick={()=>setReload(v=>v+1)}>Réessayer</button>}
  </section>;
}
