import { ApiError } from '../auth/authApi';

export type Status = 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended';
export type AssetKind = 'document' | 'logo' | 'photo';
export type ShopFields = {name:string;city:string;district:string;address:string;categories:string[];hours:string;document_type:string};
export type Shop = ShopFields & {id:number;status:Status;review_note:string;assets:AssetKind[];owner_name?:string;owner_phone?:string};
export const labels:Record<Status,string> = {draft:'Brouillon',pending:'En vérification',approved:'Approuvée',rejected:'À corriger',suspended:'Suspendue'};
export const blankShop:ShopFields = {name:'',city:'Bamako',district:'',address:'',categories:[],hours:'',document_type:''};
const base = '/api/v1/merchants/';
async function read<T>(url:string, options:RequestInit={}):Promise<T>{
  const response = await fetch(url,{...options,credentials:'same-origin',cache:'no-store'});
  const data = await response.json().catch(()=>null);
  if(!response.ok || !data) throw new ApiError(data?.error || 'Service indisponible.',response.status);
  return data as T;
}
async function post<T>(path:string,body:object|FormData):Promise<T>{
  const {csrf}=await read<{csrf:string}>('/api/v1/auth/csrf/');
  const form=body instanceof FormData;
  return read<T>(base+path,{method:'POST',headers:form?{'X-CSRFToken':csrf}:{'X-CSRFToken':csrf,'Content-Type':'application/json'},body:form?body:JSON.stringify(body)});
}
export const assetUrl=(id:number,kind:AssetKind)=>base+'assets/'+id+'/'+kind+'/';
export const merchantApi={
  async mine(){return (await read<{shop:Shop|null}>(base+'mine/')).shop;},
  async save(data:ShopFields){return (await post<{shop:Shop}>('save/',data)).shop;},
  async upload(kind:AssetKind,file:File){const data=new FormData();data.append('file',file);return (await post<{shop:Shop}>('upload/'+kind+'/',data)).shop;},
  async submit(){return (await post<{shop:Shop}>('submit/',{})).shop;},
  async list(status:string,page:number){return read<{shops:Shop[];page:number;pages:number;total:number}>(base+'admin/?'+new URLSearchParams({status,page:String(page)}));},
  async review(id:number,action:string,note:string){return (await post<{shop:Shop}>('admin/'+id+'/review/',{action,note})).shop;},
};
