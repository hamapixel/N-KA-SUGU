import {useEffect,useState,type FormEvent} from 'react';
import {ArrowLeft,CheckCircle2,FileText,Image,Store,Upload} from 'lucide-react';
import {categories} from '../home/categories';
import {assetUrl,blankShop,labels,merchantApi,type AssetKind,type Shop,type ShopFields} from './merchantApi';
import './Merchants.css';

export default function ShopPage(){
  const [shop,setShop]=useState<Shop|null>(null);
  const [form,setForm]=useState<ShopFields>(blankShop);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [dirty,setDirty]=useState(false);
  const [retry,setRetry]=useState(0);
  const [loadFailed,setLoadFailed]=useState(false);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');setLoadFailed(false);
    merchantApi.mine().then(value=>{if(active){setShop(value);if(value)setForm(value);}}).catch(e=>{if(active){setError(e.message);setLoadFailed(true);}}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[retry]);
  const editable=!shop||shop.status==='draft'||shop.status==='rejected';
  function change<K extends keyof ShopFields>(key:K,value:ShopFields[K]){setForm(old=>({...old,[key]:value}));setDirty(true);setMessage('');}
  async function run(action:()=>Promise<Shop>,success:string,resetForm=false){
    if(busy)return;
    setBusy(true);setMessage('');setError('');
    try{const value=await action();setShop(value);if(resetForm){setForm(value);setDirty(false);}setMessage(success);}
    catch(e){setError(e instanceof Error?e.message:'Une erreur est survenue.');}
    finally{setBusy(false);}
  }
  function save(e:FormEvent){e.preventDefault();void run(()=>merchantApi.save({name:form.name,city:form.city,district:form.district,address:form.address,categories:form.categories,hours:form.hours,document_type:form.document_type}),'Boutique enregistrée.',true);}
  if(loading)return <main className="merchant-page" role="status">Chargement…</main>;
  if(loadFailed)return <main className="merchant-page"><a className="account-back" href="/profil"><ArrowLeft size={19}/> Mon profil</a><p role="alert">{error}</p><button className="primary-action" onClick={()=>setRetry(v=>v+1)}>Réessayer</button></main>;
  return <main className="merchant-page">
    <a className="account-back" href="/profil"><ArrowLeft size={19}/> Mon profil</a>
    <div className="merchant-hero"><span className="merchant-icon"><Store size={30}/></span><div><h1>Ma boutique</h1><span>{shop?shop.name:'Créer ma boutique'}</span></div><span className={`status-chip status-${shop?.status||'draft'}`}>{labels[shop?.status||'draft']}</span></div>
    {shop?.status==='approved'&&<a className="primary-action" style={{textDecoration:'none'}} href="/demandes">Voir les demandes reçues</a>}
    {shop?.review_note&&<p className="merchant-note" role="status">{shop.review_note}</p>}
    {error&&<p className="account-error" role="alert">{error}</p>}
    {message&&<p className="account-success" role="status">{message}</p>}
    <form className="merchant-card account-form" onSubmit={save}>
      <h2>Informations</h2>
      <fieldset disabled={!editable||busy}>
        <div className="merchant-fields">
          <label className="field">Nom de la boutique<input className="auth-input" value={form.name} onChange={e=>change('name',e.target.value)} required maxLength={100}/></label>
          <label className="field">Ville<input className="auth-input" value={form.city} onChange={e=>change('city',e.target.value)} required maxLength={80}/></label>
          <label className="field">Quartier / marché<input className="auth-input" value={form.district} onChange={e=>change('district',e.target.value)} required maxLength={80}/></label>
          <label className="field">Adresse<input className="auth-input" value={form.address} onChange={e=>change('address',e.target.value)} maxLength={200}/></label>
          <label className="field">Horaires<input className="auth-input" placeholder="Lun–sam, 8h–18h" value={form.hours} onChange={e=>change('hours',e.target.value)} maxLength={160}/></label>
          <label className="field">Document administratif<select className="auth-input" value={form.document_type} onChange={e=>change('document_type',e.target.value)}><option value="">Sélectionner</option><option value="rccm">RCCM</option><option value="nif">NIF</option><option value="other">Autre justificatif</option></select></label>
        </div>
        <h2>Catégories</h2>
        <div className="merchant-categories">{categories.map(({id,name,Icon})=><button key={id} type="button" aria-pressed={form.categories.includes(id)} onClick={()=>change('categories',form.categories.includes(id)?form.categories.filter(c=>c!==id):[...form.categories,id])}><Icon size={19}/>{name}</button>)}</div>
      </fieldset>
      {editable&&<button className="primary-action" disabled={busy} type="submit">Enregistrer</button>}
    </form>
    {shop&&<section className="merchant-card"><h2>Documents et images</h2><div className="asset-grid">
      {([{kind:'document',label:'Justificatif PDF',accept:'application/pdf'},{kind:'logo',label:'Logo',accept:'image/jpeg,image/png'},{kind:'photo',label:'Photo boutique',accept:'image/jpeg,image/png'}] as const).map(item=>{
        const present=shop.assets.includes(item.kind);
        return <div className="asset-card" key={item.kind}>
          {present&&item.kind!=='document'?<img src={assetUrl(shop.id,item.kind)} alt={item.label}/>:item.kind==='document'?<FileText size={26}/>:<Image size={26}/>}
          <strong>{item.label}</strong>
          {present&&<a href={assetUrl(shop.id,item.kind)} target="_blank" rel="noopener noreferrer"><CheckCircle2 size={15}/> Voir le fichier</a>}
          {editable&&<label className="asset-upload"><Upload size={16}/>{present?'Remplacer':'Ajouter'}<input type="file" accept={item.accept} disabled={busy||dirty} aria-label={item.label} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void run(()=>merchantApi.upload(item.kind,file),'Fichier enregistré.');}}/></label>}
        </div>;
      })}
    </div>
    {editable&&dirty&&<p className="merchant-note">Enregistre les modifications avant d’ajouter les fichiers.</p>}
    </section>}
    {shop&&editable&&<button className="primary-action" disabled={busy||dirty||!shop.document_type||!shop.assets.includes('document')} onClick={()=>void run(()=>merchantApi.submit(),'Dossier transmis pour vérification.')}>Soumettre à la vérification</button>}
    {!shop&&error&&<button className="text-action" onClick={()=>setRetry(v=>v+1)}>Réessayer</button>}
  </main>;
}
