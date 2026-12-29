import { cloudflare } from "./cloudflare";

const FRESH = 30*86400_000, MAX = 4_000_000;
const WIDTH = {logo:160, photo:900};
export type PlaceImage = keyof typeof WIDTH;

async function download(url:string) {
  const res = await fetch(url,{signal:AbortSignal.timeout(8000),cache:"no-store"});
  const type = res.headers.get("content-type")?.split(";")[0] ?? "";
  if (!res.ok || !/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) throw Error("place_image_"+res.status);
  const body = await res.arrayBuffer();
  if (body.byteLength>MAX) throw Error("place_image_size");
  return {body,type};
}

/**
 * A place's own logo or photo, through our server: visitors are not exposed to Facebook,
 * and the source is asked once a month. If it stops answering, the last copy stays.
 */
export async function placeImage(kind:PlaceImage, source:string):Promise<{body:BodyInit; type:string}> {
  const url = kind==="logo" ? `https://graph.facebook.com/${source}/picture?width=200&height=200` : source;
  const bindings = cloudflare();
  if (!bindings) return download(url);
  const key = `places/${kind}/${encodeURIComponent(source)}`;
  const saved = await bindings.MEDIA.get(key);
  const copy = saved && {body:saved.body, type:saved.httpMetadata?.contentType ?? "image/webp"};
  if (copy && Date.now()-saved.uploaded.valueOf()<FRESH) return copy;
  try {
    const {body} = await download(url);
    const small = await bindings.IMAGES.input(new Response(body).body!).transform({width:WIDTH[kind],height:WIDTH[kind],fit:"scale-down"})
      .output({format:"image/webp",quality:80});
    const bytes = new Uint8Array(await small.response().arrayBuffer());
    // R2 refuses simultaneous writes to one key; another visitor is saving the same picture, so still show it.
    await bindings.MEDIA.put(key,bytes,{httpMetadata:{contentType:"image/webp"}})
      .catch(error=>console.warn(JSON.stringify({level:"warn",event:"place_image_save",detail:String(error).slice(0,80)})));
    return {body:bytes,type:"image/webp"};
  } catch (error) {
    if (copy) return copy;
    throw error;
  }
}
