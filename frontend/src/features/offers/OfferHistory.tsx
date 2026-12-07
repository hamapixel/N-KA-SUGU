import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Tag} from 'lucide-react';
import {offerApi,fcfa,offerLabels,type OfferHistory as History} from './offerApi';
import './Offers.css';

export default function OfferHistory({onOpen}:{onOpen:(id:number)=>void}){
  const [page,setPage]=useState(1);
  const [data,setData]=useState<History|null>(null);
  const [error,setError]=useState('');
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setData(null);setError('');
    offerApi.history(page,controller.signal).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:'Chargement impossible.');});
    return()=>controller.abort();
  },[page,reload]);
  if(error)return <div className="merchant-card"><p className="account-error" role="alert">{error}</p><button className="secondary-action" onClick={()=>setReload(v=>v+1)}>Réessayer</button></div>;
  if(!data)return <p role="status" className="request-help">Chargement…</p>;
  return <div className="merchant-card"><h2>Mes offres · {data.total}</h2>{data.offers.length===0?<p className="request-help">Aucune offre envoyée.</p>:<div className="offer-history-list">{data.offers.map(({request,offer})=><button className="offer-history-row" key={offer.id} onClick={()=>onOpen(request.id)}><span className="offer-shop-icon"><Tag size={22}/></span><span className="offer-history-title"><strong>{request.title}</strong><small>{fcfa(offer.total)}</small></span><span className="status-chip">{offerLabels[offer.status]}</span><ChevronRight size={18}/></button>)}</div>}{data.pages>1&&<div className="pagination"><button disabled={data.page<=1} onClick={()=>setPage(data.page-1)} aria-label="Précédent"><ChevronLeft/></button><span>{data.page} / {data.pages}</span><button disabled={data.page>=data.pages} onClick={()=>setPage(data.page+1)} aria-label="Suivant"><ChevronRight/></button></div>}</div>;
}
