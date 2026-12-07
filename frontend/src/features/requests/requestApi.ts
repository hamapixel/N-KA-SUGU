import {ApiError} from '../auth/authApi';

export type RequestStatus='open'|'closed'|'cancelled'|'expired';
export type RequestFields={title:string;category:string;description:string;quantity:number;unit:string;city:string;district:string};
export type ProductRequest=RequestFields & {id:number;status:RequestStatus;created_at:string;expires_at:string};
export type RequestPage={requests:ProductRequest[];page:number;pages:number;total:number};
export const statusLabels:Record<RequestStatus,string>={open:'Ouverte',closed:'Terminée',cancelled:'Annulée',expired:'Expirée'};
export const units:Record<string,string>={piece:'Pièce(s)',carton:'Carton(s)',box:'Boîte(s)',kg:'Kg',bag:'Sac(s)',litre:'Litre(s)',meter:'Mètre(s)',lot:'Lot(s)'};
export const blankRequest:RequestFields={title:'',category:'',description:'',quantity:1,unit:'piece',city:'Bamako',district:''};
const base='/api/v1/requests/';
async function read<T>(url:string,options:RequestInit={}):Promise<T>{
  const response=await fetch(url,{...options,credentials:'same-origin',cache:'no-store'});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data)throw new ApiError(data?.error||'Service indisponible.',response.status);
  return data as T;
}
async function post<T>(path:string,data:object):Promise<T>{
  const {csrf}=await read<{csrf:string}>('/api/v1/auth/csrf/');
  return read<T>(base+path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},body:JSON.stringify(data)});
}
export const requestApi={
  list(inbox:boolean,filters:{q:string;category:string;city:string;status:string;page:number},signal?:AbortSignal){
    return read<RequestPage>(base+(inbox?'inbox/':'mine/')+'?'+new URLSearchParams({...filters,page:String(filters.page)}),{signal});
  },
  async create(data:RequestFields){return (await post<{request:ProductRequest}>('create/',data)).request;},
  async finish(id:number,action:'close'|'cancel'){return (await post<{request:ProductRequest}>(id+'/finish/',{action})).request;},
};
