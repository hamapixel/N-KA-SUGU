import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,ChevronDown,ClipboardList,Clock,FileText,MapPin,RefreshCw,ShieldCheck,Store,Tag,Image as ImageIcon} from 'lucide-react';
import {categories} from '../home/categories';
import {requestApi,units,type ProductRequest} from '../requests/requestApi';
import {assetUrl,labels,type Shop} from './merchantApi';
import './ShopWorkspace.css';

export default function ShopWorkspace({shop}:{shop:Shop}){
  const approved=shop.status==='approved';
  const [total,setTotal]=useState<number|null>(null);
  const [recent,setRecent]=useState<ProductRequest[]>([]);
  const [loading,setLoading]=useState(approved);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    if(!approved)return;
    const controller=new AbortController();
    setLoading(true);setError('');setTotal(null);setRecent([]);
    requestApi.list(true,{q:'',category:'',city:'',status:'',page:1},controller.signal).then(data=>{
      if(!controller.signal.aborted){setTotal(data.total);setRecent(data.requests.slice(0,3));}
    }).catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:'Chargement impossible.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[approved,shop.id,refresh]);
  return <main className="merchant-page shop-workspace">
    <a className="account-back" href="/profil"><ArrowLeft size={19}/> Mon profil</a>
    <header className="workspace-hero">
      <div className="workspace-brand">
        <span className="workspace-logo">{shop.assets.includes('logo')?<img src={assetUrl(shop.id,'logo')} alt=""/>:<Store size={32}/>}</span>
        <div className="workspace-heading"><span className="workspace-kicker">Ma boutique</span><h1>{shop.name}</h1><span className="workspace-location"><MapPin size={15}/>{[shop.district,shop.city].filter(Boolean).join(' · ')}</span></div>
      </div>
      <span className={`status-chip status-${shop.status}`}>{approved&&<ShieldCheck size={15}/>} {labels[shop.status]}</span>
    </header>
    {shop.review_note&&<p className="merchant-note" role="status">{shop.review_note}</p>}
    {approved?<section className="workspace-activity" aria-labelledby="workspace-activity">
      <div className="workspace-section-head"><h2 id="workspace-activity">Activité</h2><button className="icon-button" type="button" onClick={()=>setRefresh(v=>v+1)} disabled={loading} aria-label="Actualiser les demandes"><RefreshCw size={19}/></button></div>
      <a className="workspace-opportunity" href="/demandes">
        <span className="workspace-tile-icon"><ClipboardList size={27}/></span>
        <div className="workspace-tile-copy"><span>Demandes disponibles</span><strong aria-live="polite">{loading?'…':total===null?'—':total.toLocaleString('fr-FR')}</strong></div>
        <span className="workspace-arrow"><ArrowRight size={21}/></span>
      </a>
      {error&&<p className="account-error" role="alert">{error}</p>}
      <section className="merchant-card workspace-recent">
        <div className="workspace-section-head"><h2>Dernières demandes</h2><a className="workspace-link" href="/demandes">Tout voir <ArrowRight size={16}/></a></div>
        {loading?<p className="workspace-empty" role="status">Chargement…</p>:error?<p className="workspace-empty">Les demandes sont indisponibles.</p>:recent.length===0?<div className="workspace-empty"><ClipboardList size={28}/><span>Aucune demande pour le moment.</span></div>:<div className="workspace-recent-list">{recent.map(item=>{
          const cat=categories.find(c=>c.id===item.category);
          const Icon=cat?.Icon||Tag;
          return <a href="/demandes" key={item.id} className="workspace-request"><span className="workspace-small-icon"><Icon size={21}/></span><span className="workspace-request-name"><strong>{item.title}</strong><small>{item.quantity.toLocaleString('fr-FR')} {units[item.unit]||item.unit} · {item.city}</small></span><ArrowRight size={18}/></a>;
        })}</div>}
      </section>
    </section>:<section className="merchant-card workspace-state"><ShieldCheck size={26}/><h2>{shop.status==='pending'?'Dossier en vérification':'Boutique suspendue'}</h2><p>{shop.status==='pending'?'Les demandes seront accessibles après approbation.':'Les demandes ne sont pas accessibles pendant la suspension.'}</p></section>}
    <details className="merchant-card workspace-dossier">
      <summary><span className="workspace-small-icon"><FileText size={22}/></span><span><strong>Dossier de la boutique</strong><small>Informations et documents</small></span><ChevronDown className="workspace-chevron" size={20}/></summary>
      <div className="workspace-dossier-body">
        <dl className="workspace-info"><div><dt>Ville</dt><dd>{shop.city}</dd></div><div><dt>Quartier / marché</dt><dd>{shop.district}</dd></div><div><dt>Adresse</dt><dd>{shop.address||'Non renseignée'}</dd></div><div><dt>Horaires</dt><dd><Clock size={15}/>{shop.hours||'Non renseignés'}</dd></div></dl>
        <h2>Catégories</h2>
        <div className="workspace-tags">{categories.filter(c=>shop.categories.includes(c.id)).map(({id,name,Icon})=><span key={id}><Icon size={16}/>{name}</span>)}</div>
        <h2>Documents et images</h2>
        <div className="workspace-files">{([{kind:'document',label:shop.document_type.toUpperCase()||'Justificatif',Icon:FileText},{kind:'logo',label:'Logo',Icon:ImageIcon},{kind:'photo',label:'Photo boutique',Icon:ImageIcon}] as const).filter(item=>shop.assets.includes(item.kind)).map(({kind,label,Icon})=><a key={kind} href={assetUrl(shop.id,kind)} target="_blank" rel="noopener noreferrer"><Icon size={20}/><span>{label}</span><ArrowRight size={16}/></a>)}</div>
      </div>
    </details>
  </main>;
}
