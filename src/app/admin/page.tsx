import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { issueReset } from "@/lib/recovery";
import ResetLink from "./ResetLink";

export const dynamic = "force-dynamic";
async function administrator() {
  const actor = await currentUser();
  if (actor?.role !== "admin") notFound();
  return actor;
}

async function changeAccess(form: FormData) {
  "use server";
  const actor = await administrator();
  const target = z.string().min(1).max(64).parse(form.get("id"));
  const action = z.enum(["suspend","restore"]).parse(form.get("action"));
  await run(`INSERT INTO access_events(actor,target,action,created_at)
    SELECT ?,id,?,? FROM users WHERE id=? AND role='owner'
    AND EXISTS (SELECT 1 FROM users WHERE id=? AND role='admin')`,
    [actor.id,action,Date.now(),target,actor.id]);
  revalidatePath("/admin");
}

/** For owners who cannot receive email: support checks who they are, then hands over this link. */
async function resetLink(target: string) {
  "use server";
  const actor = await administrator();
  const owner = await get<{id:string}>("SELECT id FROM users WHERE id=? AND role='owner'",[z.string().min(1).max(64).parse(target)]);
  if (!owner) return "";
  let link = "";
  await issueReset(owner.id, async token => { link = `${process.env.SITE_URL ?? ""}/reset#${token}`; }, 3_600_000);
  console.log(JSON.stringify({ level: "info", event: "admin_reset_link", actor: actor.id, target: owner.id }));
  return link;
}

export default async function Admin() {
  await administrator();
  const [summary,owners,events] = await Promise.all([
    get<{users:number; shops:number; bytes:number}>(`SELECT (SELECT count(*) FROM users) users,
      (SELECT count(*) FROM shops) shops, (SELECT coalesce(sum(size),0) FROM media) bytes`),
    all<{id:string;email:string;blocked:number;stores:string}>(`SELECT u.id,u.email,
      EXISTS(SELECT 1 FROM suspended WHERE user_id=u.id) blocked,
      group_concat(s.slug || ' · ' || s.plan, ', ') stores FROM users u LEFT JOIN shops s ON s.owner_id=u.id
      WHERE u.role='owner' GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`),
    all<{id:number;target:string;actor:string;action:string;created_at:number}>("SELECT * FROM access_events ORDER BY id DESC LIMIT 50"),
  ]);
  return <main className="container-x space-y-6 py-12">
    <h1 className="text-2xl font-bold">Cafely · Платформын удирдлага</h1>
    <Link className="btn btn-ghost" href="/admin/maps">Google Maps · Байршил шалгах</Link>
    <p>{summary?.users} хэрэглэгч · {summary?.shops} дэлгүүр · {Math.ceil(Number(summary?.bytes)/1024)} KB зураг</p>
    <h2 className="font-bold">Сүүлийн 200 эзэмшигч</h2>
    {owners.map(o => <details className="card p-4" key={o.id}>
      <summary className="cursor-pointer break-all">{o.email} · {o.blocked ? "Түр хаасан" : "Идэвхтэй"}</summary>
      <p className="my-3">{o.stores || "Дэлгүүргүй"} · {o.id}</p>
      <form action={changeAccess}>
        <input type="hidden" name="id" value={o.id}/>
        <button className="btn btn-ghost" name="action" value={o.blocked ? "restore" : "suspend"}>
          {o.blocked ? "Эрх сэргээх" : "Нэвтрэх эрх болон сайтуудыг түр хаах"}
        </button>
      </form>
      <ResetLink issue={resetLink.bind(null,o.id)}/>
    </details>)}
    <h2 className="font-bold">Эрхийн өөрчлөлт · сүүлийн 50</h2>
    {events.map(e => <p className="break-all text-sm" key={e.id}>{new Date(e.created_at).toISOString()} · {e.actor} → {e.target} · {e.action}</p>)}
  </main>;
}
