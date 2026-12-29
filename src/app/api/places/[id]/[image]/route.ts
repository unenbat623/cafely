import { listedPlaces } from "@/lib/mapReviews";
import { placeImage } from "@/lib/placeImages";
import { placeId } from "@/lib/places";

export const dynamic = "force-dynamic";

/** Only pictures named in our own dataset are fetched, never an address from the request. */
export async function GET(_:Request, {params}:{params:Promise<{id:string;image:string}>}) {
  const {id,image} = await params;
  const place = listedPlaces.find(c=>c.osm===placeId(id));
  const source = image==="logo" ? place?.logo : image==="photo" ? place?.photo : undefined;
  if (!source) return new Response(null,{status:404});
  try {
    const {body,type} = await placeImage(image as "logo"|"photo",source);
    return new Response(body,{headers:{"Content-Type":type,"Cache-Control":"public, max-age=86400, stale-while-revalidate=604800","X-Content-Type-Options":"nosniff"}});
  } catch (error) {
    console.error(JSON.stringify({level:"error",event:"place_image",detail:error instanceof Error ? error.message.slice(0,60) : ""}));
    return new Response(null,{status:502,headers:{"Cache-Control":"public, max-age=600"}});
  }
}
