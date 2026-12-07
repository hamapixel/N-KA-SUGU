import {useState,type FormEvent} from 'react';
import {Send,Minus,Plus} from 'lucide-react';
import {categories} from '../home/categories';
import {blankRequest,units,requestApi,type RequestFields,type ProductRequest} from './requestApi';
import type {Prefill} from './prefill';
import './Requests.css';

export default function RequestForm({prefill,onCreated,onCancel}:{prefill:Prefill;onCreated:(item:ProductRequest)=>void;onCancel:()=>void}){
  const [form,setForm]=useState<RequestFields>({...blankRequest,title:prefill.title,category:prefill.category});
  const [quantity,setQuantity]=useState('1');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  function change<K extends keyof RequestFields>(key:K,value:RequestFields[K]){setForm(old=>({...old,[key]:value}));}
  function adjust(delta:number){setQuantity(String(Math.min(1000000,Math.max(1,(Number(quantity)||1)+delta))));}
  async function submit(e:FormEvent){
    e.preventDefault();if(busy)return;setError('');
    const n=Number(quantity);
    if(!Number.isInteger(n)||n<1||n>1000000){setError('Quantité comprise entre 1 et 1 000 000.');return;}
    setBusy(true);
    try{onCreated(await requestApi.create({...form,quantity:n}));}
    catch(e){setError(e instanceof Error?e.message:'Publication impossible.');}
    finally{setBusy(false);}
  }
  return <form className="merchant-card account-form request-form" onSubmit={submit}>
    <h2>Nouvelle demande</h2>
    <fieldset disabled={busy}>
      <label className="field">Article recherché<input className="auth-input" value={form.title} onChange={e=>change('title',e.target.value)} placeholder="Ex. Brouette Top Lion" maxLength={160} required/></label>
      <label className="field">Catégorie<select className="auth-input" value={form.category} onChange={e=>change('category',e.target.value)} required><option value="">Sélectionner</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <div className="merchant-fields">
        <div className="field"><label htmlFor="request-quantity">Quantité</label><div className="quantity-stepper"><button type="button" aria-label="Diminuer la quantité" disabled={Number(quantity)<=1} onClick={()=>adjust(-1)}><Minus size={18}/></button><input id="request-quantity" className="auth-input" type="number" min={1} max={1000000} step={1} value={quantity} onChange={e=>setQuantity(e.target.value)} required/><button type="button" aria-label="Augmenter la quantité" disabled={Number(quantity)>=1000000} onClick={()=>adjust(1)}><Plus size={18}/></button></div></div>
        <label className="field">Unité<select className="auth-input" value={form.unit} onChange={e=>change('unit',e.target.value)}>{Object.entries(units).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="field">Ville<input className="auth-input" value={form.city} onChange={e=>change('city',e.target.value)} maxLength={80} required/></label>
        <label className="field">Quartier / marché<input className="auth-input" value={form.district} onChange={e=>change('district',e.target.value)} maxLength={80} placeholder="Facultatif"/></label>
      </div>
      <label className="field">Précisions<textarea className="auth-input" rows={3} value={form.description} onChange={e=>change('description',e.target.value)} maxLength={600} placeholder="Modèle, couleur, dimensions…"/></label>
    </fieldset>
    <p className="request-help">Visible 7 jours par les boutiques approuvées de cette catégorie. N'indique pas de coordonnées personnelles.</p>
    {error&&<p className="account-error" role="alert">{error}</p>}
    <div className="request-actions"><button className="primary-action" type="submit" disabled={busy}><Send size={18}/>{busy?'Publication…':'Publier ma demande'}</button><button type="button" className="secondary-action" disabled={busy} onClick={onCancel}>Retour</button></div>
  </form>;
}
