import { paymentProvider, platformMerchant, reconcile } from "@/lib/billing";
import { z } from "zod";

export const dynamic = "force-dynamic";

/** Only a hint to look: reconcile() asks QPay before anything changes. */
async function callback(request: Request) {
  const provider = paymentProvider();
  if (!provider) return new Response(null, { status: 503 });
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("reference"));
  if (!id.success) return new Response(null, { status: 400 });
  try {
    return await reconcile(provider, id.data, platformMerchant()) ? new Response("SUCCESS") : new Response(null, { status: 409 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export { callback as GET, callback as POST };
