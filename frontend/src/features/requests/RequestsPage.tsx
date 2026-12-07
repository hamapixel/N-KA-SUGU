import {useEffect,useState} from 'react';
import {ClipboardList,Plus,Search,RefreshCw,ChevronLeft,ChevronRight,Store} from 'lucide-react';
import type {User} from '../auth/authApi';
import {ApiError} from '../auth/authApi';
import {categories} from '../home/categories';
import {clearPrefill,readPrefill} from './prefill';
import {requestApi,statusLabels,type ProductRequest} from './requestApi';
import RequestForm from './RequestForm';
import RequestCard from './RequestCard';
import OffersPanel from '../offers/OffersPanel';
import OfferHistory from '../offers/OfferHistory';
import '../merchants/Merchants.css';
import '../auth/AuthPage.css';
import '../home/HomePage.css';
import './Requests.css';

export default function RequestsPage({user}:{user:User}){
  const inbox=user.role==='merchant';
  const [prefill]=useState(readPrefill);
  const [creating,setCreating]=useState(!inbox&&prefill.start);
  const [q,setQ]=useState(inbox?prefill.title:'');
  const [category,setCategory]=useState(inbox?prefill.category:'');
  const [city,setCity]=useState('');
  const [status,setStatus]=useState('');
  const [page,setPage]=useState(1);
  const [pages,setPages]=useState(1);
  const [total,setTotal]=useState(0);
  const [items,setItems]=useState<ProductRequest[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [blocked,setBlocked]=useState(false);
  const [error,setError]=useState('');
  const [actionError,setActionError]=useState('');
  const [message,setMessage]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [confirm,setConfirm]=useState<{item:ProductRequest;action:'close'|'cancel'}|null>(null);
  const [useInitial,setUseInitial]=useState(true);
  const [offerId,setOfferId]=useState<number|null>(null);
  const [history,setHistory]=useState(false);

  useEffect(()=>{clearPrefill();},[]);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');setBlocked(false);
    const timer=window.setTimeout(()=>{
      requestApi.list(inbox,{q,category,city,status,page},controller.signal).then(data=>{
        if(!controller.signal.aborted){setItems(data.requests);setPages(data.pages);setTotal(data.total);if(data.page!==page)setPage(data.page);}
      }).catch(err=>{
        if(!controller.signal.aborted){setItems([]);setTotal(0);setPages(1);setBlocked(err instanceof ApiError&&err.status===403);setError(err instanceof Error?err.message:'Chargement impossible.');}
      }).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },220);
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[inbox,q,category,city,status,page,refresh]);

  function created(){setCreating(false);setUseInitial(false);setPage(1);setQ('');setCategory('');setCity('');setStatus('');setMessage('Demande publiée.');setRefresh(v=>v+1);}
  async function finish(){
    if(!confirm||busy)return;
    setBusy(true);setActionError('');setMessage('');
    try{await requestApi.finish(confirm.item.id,confirm.action);setConfirm(null);setMessage('Demande mise à jour.');setRefresh(v=>v+1);}
    catch(e){setActionError(e instanceof Error?e.message:'Action impossible.');}
    finally{setBusy(false);}
  }
  return <main className="merchant-page requests-page">
    <div className="merchant-hero"><span className="merchant-icon"><ClipboardList size={30}/></span><div><h1>{inbox?'Demandes reçues':'Mes demandes'}</h1><span>{inbox?'Dans tes catégories':'Retrouve tes recherches'}</span></div>{!inbox&&!creating&&offerId===null&&<button className="request-new" type="button" onClick={()=>{setUseInitial(false);setCreating(true);setMessage('');}}><Plus size={19}/> Nouvelle</button>}</div>
    {offerId!==null?<OffersPanel key={offerId} id={offerId} inbox={inbox} onBack={()=>{setOfferId(null);setRefresh(v=>v+1);}}/>:<>
    {inbox&&<div className="offer-tabs" role="group" aria-label="Espace commerçant"><button aria-pressed={!history} onClick={()=>setHistory(false)}>Demandes reçues</button><button aria-pressed={history} onClick={()=>setHistory(true)}>Mes offres</button></div>}
    {inbox&&history?<OfferHistory onOpen={setOfferId}/>:creating&&!inbox?<RequestForm prefill={useInitial?prefill:{title:'',category:'',start:false}} onCreated={created} onCancel={()=>{setCreating(false);setUseInitial(false);}}/>:<>
      <section className="merchant-card request-filters">
        <div className="request-search"><Search size={20}/><input aria-label="Rechercher une demande" className="auth-input" value={q} maxLength={160} placeholder="Rechercher une demande…" onChange={e=>{setQ(e.target.value);setPage(1);}}/><button type="button" className="icon-button" aria-label="Actualiser" onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={19}/></button></div>
        <div className="request-filter-grid">
          <label className="field">Catégorie<select className="auth-input" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}><option value="">Toutes</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="field">Ville<input className="auth-input" value={city} maxLength={80} placeholder="Toutes" onChange={e=>{setCity(e.target.value);setPage(1);}}/></label>
          {!inbox&&<label className="field">Statut<select className="auth-input" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">Tous</option>{Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
        </div>
      </section>
      {message&&<p className="account-success" role="status">{message}</p>}
      {confirm&&<section className="merchant-card" aria-label="Confirmation"><h2>{confirm.action==='close'?'Terminer cette demande ?':'Annuler cette demande ?'}</h2><p className="request-description">{confirm.item.title}</p>{actionError&&<p className="account-error" role="alert">{actionError}</p>}<div className="request-actions"><button className="primary-action" disabled={busy} onClick={()=>void finish()}>Confirmer</button><button className="secondary-action" disabled={busy} onClick={()=>setConfirm(null)}>Retour</button></div></section>}
      {loading?<p role="status" className="request-help">Chargement…</p>:error?<div className="merchant-card"><p className="account-error" role="alert">{error}</p>{blocked&&inbox?<a className="primary-action" href="/boutique"><Store size={18}/> Ma boutique</a>:<button className="secondary-action" onClick={()=>setRefresh(v=>v+1)}>Réessayer</button>}</div>:<>
        <div className="request-count">{total} demande{total!==1?'s':''}</div>
        {items.length===0?<div className="merchant-card request-empty"><ClipboardList size={34}/><h2>Aucune demande</h2>{!inbox&&<button className="primary-action" onClick={()=>{setUseInitial(false);setCreating(true);}}>Nouvelle demande</button>}</div>:<div className="request-list">{items.map(item=><RequestCard key={item.id} item={item} inbox={inbox} busy={busy||!!confirm} onOffers={setOfferId} onAction={(item,action)=>{setActionError('');setConfirm({item,action});}}/>)}</div>}
        {pages>1&&<div className="pagination"><button disabled={page<=1} aria-label="Précédent" onClick={()=>setPage(v=>v-1)}><ChevronLeft/></button><span>{page} / {pages}</span><button disabled={page>=pages} aria-label="Suivant" onClick={()=>setPage(v=>v+1)}><ChevronRight/></button></div>}
      </>}
    </>}
    </>}
  </main>;
}
