import type { OrderRequest } from "./orderTypes";

const DAY=86_400_000;
const key=(slug:string)=>"cafely:order:"+slug;

export function rememberOrder(slug:string,id:string,pending:boolean,request?:OrderRequest) {
  try {
    sessionStorage.setItem(key(slug),JSON.stringify({id,pending,request,at:Date.now()}));
    return true;
  } catch { return false; }
}

export function forgetOrder(slug:string,id:string) {
  try {
    if (lastOrder(slug)?.id===id) sessionStorage.removeItem(key(slug));
  } catch { /* Storage is optional. */ }
}

function validRequest(raw:unknown,id:string):raw is OrderRequest {
  if (!raw || typeof raw!=="object") return false;
  const r=raw as OrderRequest;
  return r.id===id && typeof r.note==="string" && typeof r.currency==="string" && typeof r.destination==="string" &&
    Array.isArray(r.items) && r.items.length>0 && r.items.length<=30 && r.items.every(i=>i && typeof i.id==="string" && Number.isInteger(i.qty) && i.qty>0 && i.qty<=20 && Number.isFinite(i.price) && i.price>=0);
}

export function lastOrder(slug:string):{id:string;pending:boolean;request?:OrderRequest}|null {
  try {
    const saved=JSON.parse(sessionStorage.getItem(key(slug)) || "null");
    // Never expire an unresolved request silently: it could already be in the kitchen.
    if (!saved || typeof saved.id!=="string" || (!saved.pending && !(Date.now()-saved.at<DAY))) return null;
    return {id:saved.id,pending:saved.pending===true,request:validRequest(saved.request,saved.id)?saved.request:undefined};
  } catch { return null; }
}

export function markOrderSeen(slug:string,id:string) {
  // Viewing an older ticket must not overwrite a newer unresolved request.
  const saved=lastOrder(slug);
  if (!saved || saved.id===id || !saved.pending) rememberOrder(slug,id,false);
}
