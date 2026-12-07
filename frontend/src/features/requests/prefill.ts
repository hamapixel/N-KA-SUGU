import {categories} from '../home/categories';
export type Prefill={title:string;category:string;start:boolean};
const key='nkasugu-request-prefill';
export function normalizePrefill(value:unknown):Prefill{
  const data=value && typeof value==='object'?value as Partial<Prefill>:{};
  return {title:typeof data.title==='string'?data.title.trim().slice(0,160):'',category:categories.some(c=>c.id===data.category)?String(data.category):'',start:data.start===true};
}
export function storePrefill(title:string,category:string){
  try{sessionStorage.setItem(key,JSON.stringify(normalizePrefill({title,category,start:true})));}catch{/* Optional browser storage. */}
}
export function readPrefill():Prefill{
  try{return normalizePrefill(JSON.parse(sessionStorage.getItem(key)||'null'));}catch{return normalizePrefill(null);}
}
export function clearPrefill(){try{sessionStorage.removeItem(key);}catch{/* Optional browser storage. */}}
