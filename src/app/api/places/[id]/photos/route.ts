import { cloudflare } from "@/lib/cloudflare";
import { placePhotos } from "@/lib/googlePhotos";
import { placeDetails } from "@/lib/mapReviews";
import { placeId } from "@/lib/places";
import { digest } from "@/lib/security";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"no-store"};

/** POST, so crawlers and link previews never spend the photo allowance. */
export async function POST(req:Request, {params}:{params:Promise<{id:string}>}) {
  if (req.headers.get("sec-fetch-site") && req.headers.get("sec-fetch-site")!=="same-origin") return Response.json({error:"failed"},{status:403,headers});
  const found = await placeDetails(placeId((await params).id));
  if (!found) return Response.json({error:"none"},{status:404,headers});
  const ip = cloudflare() ? req.headers.get("cf-connecting-ip") : process.env.VERCEL ? req.headers.get("x-vercel-forwarded-for") : null;
  return Response.json(await placePhotos(found.place,digest("photos:"+(ip ?? "local"))),{headers});
}
