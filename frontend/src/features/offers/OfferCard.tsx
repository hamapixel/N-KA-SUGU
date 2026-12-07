import {useState,type FormEvent} from 'react';
import {MapPin,Store,CheckCircle2,ChevronDown} from 'lucide-react';
import {availabilityLabels,eventLabels,fcfa,offerLabels,parsePrice,type Offer} from './offerApi';

export default function OfferCard({offer,quantity,inbox,busy,onAction}:{offer:Offer;quantity:number;inbox:boolean;busy:boolean;onAction:(data:object,label:string)=>void}){
  const [counter,setCounter]=useState('');
  const [negotiating,setNegotiating]=useState(false);
  const [error,setError]=useState('');
  const available=offer.actionable&&offer.status==='offered';
  function submit(e:FormEvent){
    e.preventDefault();const price=parsePrice(counter);
    if(price===null||price>=offer.unit_price){setError('Saisis un prix inférieur au prix proposé.');return;}
    setError('');setNegotiating(false);
    onAction({action:'counter',offer_id:offer.id,version:offer.version,unit_price:price},'Envoyer la contre-proposition de '+fcfa(price)+' par unité ?');
  }
  return <article className="offer-card">
    <div className="offer-card-head"><span className="offer-shop-icon"><Store size={23}/></span><div><strong>{offer.shop_name}</strong><small><MapPin size={14}/>{[offer.district,offer.city].filter(Boolean).join(' · ')}</small></div><span className={`status-chip offer-status-${offer.status}`}>{offerLabels[offer.status]}</span></div>
    <div className="offer-pricing"><div><small>Prix unitaire</small><strong>{fcfa(offer.unit_price)}</strong></div><div><small>Total · {quantity.toLocaleString('fr-FR')}</small><strong>{fcfa(offer.total)}</strong></div></div>
    <div className="offer-availability"><CheckCircle2 size={16}/>{availabilityLabels[offer.availability]}</div>
    {offer.note&&<p className="request-description">{offer.note}</p>}
    {offer.counter_price!==null&&offer.status==='countered'&&<p className="offer-counter-note">Contre-proposition : <strong>{fcfa(offer.counter_price)}</strong> / unité</p>}
    {!offer.actionable&&offer.status!=='selected'&&<small className="request-help">Cette offre n’est plus modifiable.</small>}
    {!inbox&&available&&<div className="request-actions"><button className="primary-action" disabled={busy} onClick={()=>onAction({action:'select',offer_id:offer.id,version:offer.version},'Retenir cette offre à '+fcfa(offer.total)+' ? Les autres offres seront écartées. Aucun paiement ne sera effectué.')}>Retenir</button><button className="secondary-action" disabled={busy} onClick={()=>{setNegotiating(v=>!v);setError('');}}>Négocier</button></div>}
    {!inbox&&available&&negotiating&&<form className="account-form" onSubmit={submit}><label className="field">Ton prix unitaire (FCFA)<input className="auth-input" inputMode="numeric" value={counter} onChange={e=>setCounter(e.target.value)} maxLength={10} required/></label>{error&&<p className="account-error" role="alert">{error}</p>}<button className="primary-action" disabled={busy}>Proposer</button></form>}
    {inbox&&offer.actionable&&['offered','countered'].includes(offer.status)&&<div className="request-actions">
      {offer.status==='countered'&&<button className="primary-action" disabled={busy} onClick={()=>onAction({action:'accept_counter',version:offer.version},'Accepter ce nouveau prix ? Le client devra ensuite retenir l’offre.')}>Accepter le prix</button>}
      <button className="danger-action" disabled={busy} onClick={()=>onAction({action:'withdraw',version:offer.version},'Retirer cette offre ?')}>Retirer</button>
    </div>}
    {!!offer.events?.length&&<details className="offer-events"><summary>Historique <ChevronDown size={16}/></summary>{offer.events.map((event,index)=><div key={index}><span>{eventLabels[event.action]||event.action}</span><strong>{fcfa(event.action==='counter'&&event.counter_price!==null?event.counter_price:event.unit_price)}</strong><small>{new Date(event.created_at).toLocaleString('fr-FR',{timeZone:'Africa/Bamako'})}</small></div>)}</details>}
  </article>;
}
