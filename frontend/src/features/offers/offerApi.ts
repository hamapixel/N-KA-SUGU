import {ApiError} from '../auth/authApi';
import type {ProductRequest} from '../requests/requestApi';

export type OfferStatus='offered'|'countered'|'selected'|'withdrawn'|'declined';
export type Availability='available'|'on_order';
export type OfferEvent={action:string;unit_price:number;counter_price:number|null;created_at:string};
export type Offer={id:number;shop_name:string;city:string;district:string;unit_price:number;counter_price:number|null;total:number;availability:Availability;note:string;status:OfferStatus;version:number;actionable:boolean;updated_at:string;events?:OfferEvent[]};
export type OfferDetail={request:ProductRequest;offers:Offer[]};
export type OfferHistory={offers:{request:ProductRequest;offer:Offer}[];page:number;pages:number;total:number};
export const offerLabels:Record<OfferStatus,string>={offered:'Proposée',countered:'Contre-proposition',selected:'Retenue',withdrawn:'Retirée',declined:'Non retenue'};
export const availabilityLabels:Record<Availability,string>={available:'Disponible',on_order:'Sur commande'};
export const eventLabels:Record<string,string>={publish:'Prix proposé',counter:'Contre-proposition',accept_counter:'Contre-proposition acceptée',select:'Offre retenue',withdraw:'Offre retirée',declined:'Offre non retenue'};
export function fcfa(amount:number){return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}).format(amount)+' FCFA';}
export function parsePrice(value:string):number|null{
  if(!/^[0-9]+$/.test(value.trim()))return null;
  const price=Number(value);
  return Number.isSafeInteger(price)&&price>=1&&price<=1000000000?price:null;
}
const base='/api/v1/offers/';
async function read<T>(url:string,options:RequestInit={}):Promise<T>{
  const response=await fetch(url,{...options,credentials:'same-origin',cache:'no-store'});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw new ApiError(data?.error||'Service indisponible.',response.status);
  return data as T;
}
export const offerApi={
  detail(id:number,signal?:AbortSignal){return read<OfferDetail>(base+id+'/',{signal});},
  history(page:number,signal?:AbortSignal){return read<OfferHistory>(base+'mine/?'+new URLSearchParams({page:String(page)}),{signal});},
  async change(id:number,data:object){
    const {csrf}=await read<{csrf:string}>('/api/v1/auth/csrf/');
    return read<{offer:Offer;request:ProductRequest}>(base+id+'/change/',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},body:JSON.stringify(data)});
  }
};
