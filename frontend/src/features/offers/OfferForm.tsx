import {useState,type FormEvent} from 'react';
import {Send} from 'lucide-react';
import {availabilityLabels,fcfa,parsePrice,type Availability,type Offer} from './offerApi';

export default function OfferForm({offer,quantity,busy,onAction}:{offer?:Offer;quantity:number;busy:boolean;onAction:(data:object,label:string)=>void}){
  const [price,setPrice]=useState(offer?String(offer.unit_price):'');
  const [availability,setAvailability]=useState<Availability>(offer?.availability||'available');
  const [note,setNote]=useState(offer?.note||'');
  const [error,setError]=useState('');
  const amount=parsePrice(price);
  function submit(e:FormEvent){
    e.preventDefault();
    if(amount===null){setError('Saisis un prix unitaire entier valide.');return;}
    setError('');
    onAction({action:'publish',version:offer?.version||0,unit_price:amount,availability,note},'Envoyer cette offre à '+fcfa(amount*quantity)+' ?');
  }
  return <form className="merchant-card account-form" onSubmit={submit}>
    <h2>{offer?'Modifier mon offre':'Proposer un prix'}</h2>
    <fieldset disabled={busy}>
      <label className="field">Prix unitaire (FCFA)<input className="auth-input" inputMode="numeric" maxLength={10} value={price} onChange={e=>setPrice(e.target.value)} placeholder="Ex. 8500" required/></label>
      <label className="field">Disponibilité<select className="auth-input" value={availability} onChange={e=>setAvailability(e.target.value as Availability)}>{Object.entries(availabilityLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="field">Précisions<textarea className="auth-input" value={note} onChange={e=>setNote(e.target.value)} maxLength={300} rows={2} placeholder="Facultatif"/></label>
      <div className="offer-total"><span>Montant total</span><strong>{amount===null?'—':fcfa(amount*quantity)}</strong></div>
    </fieldset>
    {error&&<p className="account-error" role="alert">{error}</p>}
    <button className="primary-action" disabled={busy} type="submit"><Send size={18}/> Envoyer mon offre</button>
  </form>;
}
