import { paymentProvider, reconcile } from "@/lib/billing";
import { z } from "zod";

export async function POST(request: Request) {
  const provider = paymentProvider();
  const merchant = process.env.QPAY_MERCHANT_ID;
  if (!provider || !merchant) return new Response(null, { status: 503 });
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("reference"));
  if (!id.success) return new Response(null, { status: 400 });
  try {
    return new Response(null, { status: await reconcile(provider, id.data, merchant) ? 204 : 409 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
