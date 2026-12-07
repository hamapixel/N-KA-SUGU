import {useEffect,useState} from 'react';
import {ArrowLeft,ChevronLeft,ChevronRight,FileText,LogOut,Store} from 'lucide-react';
import {authApi,type User} from '../auth/authApi';
import {assetUrl,labels,merchantApi,type Shop,type Status} from './merchantApi';
import {categories} from '../home/categories';
import './Merchants.css';

export default function AdminShops({user,onLogout}:{user:User;onLogout:()=>void}){
  const [status,setStatus]=useState<Status|''>('pending');
  const [page,setPage]=useState(1);
  const [pages,setPages]=useState(1);
  const [total,setTotal]=useState(0);
  const [shops,setShops]=useState<Shop[]>([]);
  const [selected,setSelected]=useState<Shop|null>(null);
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');
    merchantApi.list(status,page).then(data=>{if(active){setShops(data.shops);setPage(data.page);setPages(data.pages);setTotal(data.total);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[status,page,refresh]);
  async function review(action:string){
    if(!selected||busy)return;
    if(['reject','suspend','reopen'].includes(action)&&!note.trim()){setError('Saisis le motif.');return;}
    setBusy(true);setError('');
    try{await merchantApi.review(selected.id,action,note);setSelected(null);setNote('');setRefresh(v=>v+1);}
    catch(e){setError(e instanceof Error?e.message:'Une erreur est survenue.');}
    finally{setBusy(false);}
  }
  async function logout(){
    if(busy)return;setBusy(true);try{await authApi.logout();onLogout();}catch(e){setError(e instanceof Error?e.message:'Déconnexion impossible.');}finally{setBusy(false);}
  }
  return <main className="merchant-page">
    <div className="merchant-hero"><span className="merchant-icon"><Store size={30}/></span><div><h1>Boutiques</h1><span>{user.name} · Superadmin</span></div><button className="merchant-logout" type="button" onClick={()=>void logout()} disabled={busy} aria-label="Déconnexion"><LogOut size={21}/></button></div>
    <div className="merchant-card">
      <div className="merchant-toolbar"><label className="field">Statut<select className="auth-input" value={status} onChange={e=>{setStatus(e.target.value as Status|'');setPage(1);setSelected(null);setNote('');}}><option value="">Toutes</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><span>{total} boutique(s)</span></div>
      {error&&<p className="account-error" role="alert">{error}</p>}
      {loading?<p role="status">Chargement…</p>:shops.length===0?<p className="merchant-note">Aucune boutique.</p>:<div className="shop-list">{shops.map(shop=><button key={shop.id} className="shop-row" type="button" onClick={()=>{setSelected(shop);setNote('');setError('');}}>
        <span className="shop-avatar">{shop.assets.includes('logo')?<img src={assetUrl(shop.id,'logo')} alt=""/>:<Store size={23}/>}</span><span className="shop-row-name"><strong>{shop.name}</strong><small>{shop.district}, {shop.city}</small></span><span className={`status-chip status-${shop.status}`}>{labels[shop.status]}</span><ChevronRight size={18}/>
      </button>)}</div>}
      {pages>1&&<div className="pagination"><button disabled={page<=1} aria-label="Précédent" onClick={()=>setPage(v=>v-1)}><ChevronLeft/></button><span>{page} / {pages}</span><button disabled={page>=pages} aria-label="Suivant" onClick={()=>setPage(v=>v+1)}><ChevronRight/></button></div>}
    </div>
    {selected&&<section className="merchant-card review-card" aria-label="Dossier sélectionné"><button className="text-action review-back" onClick={()=>setSelected(null)}><ArrowLeft size={17}/> Fermer</button><h2>{selected.name}</h2><span className={`status-chip status-${selected.status}`}>{labels[selected.status]}</span>
      <dl><dt>Responsable</dt><dd>{selected.owner_name} · {selected.owner_phone}</dd><dt>Localisation</dt><dd>{selected.district}, {selected.city} {selected.address}</dd><dt>Horaires</dt><dd>{selected.hours||'Non renseignés'}</dd><dt>Catégories</dt><dd>{selected.categories.map(id=>categories.find(c=>c.id===id)?.name||id).join(', ')}</dd><dt>Document</dt><dd>{selected.document_type.toUpperCase()||'Non renseigné'}</dd></dl>
      {selected.assets.includes('document')&&<a className="secondary-action" href={assetUrl(selected.id,'document')}><FileText size={19}/> Télécharger le justificatif</a>}
      {selected.assets.includes('photo')&&<img className="shop-photo" src={assetUrl(selected.id,'photo')} alt="Photo de la boutique"/>}
      {selected.review_note&&<p className="merchant-note">{selected.review_note}</p>}
      {selected.status!=='draft'&&selected.status!=='rejected'&&<label className="field">Motif / observation<textarea className="auth-input" value={note} maxLength={300} onChange={e=>setNote(e.target.value)}/></label>}
      <div className="review-actions">
        {selected.status==='pending'&&<><button className="primary-action" disabled={busy} onClick={()=>void review('approve')}>Approuver</button><button className="danger-action" disabled={busy} onClick={()=>void review('reject')}>À corriger</button></>}
        {selected.status==='approved'&&<><button className="danger-action" disabled={busy} onClick={()=>void review('suspend')}>Suspendre</button><button className="secondary-action" disabled={busy} onClick={()=>void review('reopen')}>Rouvrir le dossier</button></>}
        {selected.status==='suspended'&&<button className="primary-action" disabled={busy} onClick={()=>void review('resume')}>Réactiver</button>}
      </div>
    </section>}
  </main>;
}
