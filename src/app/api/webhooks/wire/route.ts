import { z } from "zod";
import { verifyWireSignature } from "@/lib/wire";
import { settleWireWebhook } from "@/lib/wire-payments";

export const dynamic = "force-dynamic";
const Event=z.object({type:z.string(),data:z.unknown().optional()});
const Success=z.object({id:z.string().regex(/^pi_[a-zA-Z0-9_-]{1,150}$/)});
export async function POST(request:Request) {
  const secret=process.env.WIRE_WEBHOOK_SECRET;
  if(!secret)return new Response(null,{status:503});
  // Verify the raw bytes before parsing; bound memory even when Content-Length is absent.
  const reader=request.body?.getReader();if(!reader)return new Response(null,{status:400});
  const chunks:Uint8Array[]=[];let size=0;
  try {for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();return new Response(null,{status:413});}chunks.push(value);}}
  catch{return new Response(null,{status:400});}
  const raw=Buffer.concat(chunks);
  if(!verifyWireSignature(raw,request.headers.get("WirePayment-Signature")??"",secret))return new Response(null,{status:400});
  try {
    const e=Event.parse(JSON.parse(raw.toString("utf8")));
    if(e.type==="payment_intent.succeeded"||e.type==="payment_intent.canceled") {
      const {id}=Success.parse(e.data);
      await settleWireWebhook(id); // authenticates the actual intent via the saved project, not the webhook payload.
    }
    return new Response(null,{status:204});
  } catch {return new Response(null,{status:503});}
}
