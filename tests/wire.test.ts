import test,{mock} from "node:test";
import assert from "node:assert/strict";
import {createHmac,randomUUID} from "node:crypto";
import {run,get} from "../src/lib/db";
import {createShop} from "../src/lib/shops";
import {safeCheckout,verifyWireSignature} from "../src/lib/wire";
import * as w from "../src/lib/wire-payments";
import * as p from "../src/lib/payments";
import * as b from "../src/lib/billing";

process.env.DATABASE_FILE=":memory:";delete process.env.TURSO_DATABASE_URL;delete process.env.VERCEL;
Object.assign(process.env,{SEED_DEMO:"0",SITE_URL:"https://cafely.test",CREDENTIAL_KEY:"ab".repeat(32),WIRE_SHOPS_ENABLED:"1",WIRE_BILLING_ENABLED:"1"});
const shopKey="sk_live_fixture-merchant-a",platformKey="sk_live_fixture-cafely-platform",secret="whsec_fixture-signing-key";
process.env.WIRE_API_KEY=platformKey;process.env.WIRE_WEBHOOK_SECRET=secret;

type Intent={id:string;object:string;amount:number;currency:string;status:string;metadata:Record<string,string>;livemode:boolean;expires_at:number;key:string};
function fakeWire() {
  const intents=new Map<string,Intent>(),replays=new Map<string,unknown>();
  let lost=false,wrongUrl=false;
  const requests:{path:string;key:string;idem:string;body:Record<string,unknown>}[]=[];
  mock.method(globalThis,"fetch",async(url:string,init:RequestInit)=>{
    const u=new URL(url),headers=init.headers as Record<string,string>,key=headers.Authorization.slice(7),idem=headers["Idempotency-Key"],body=init.body?JSON.parse(String(init.body)):{};
    assert.equal(u.origin,"https://api.wire.mn");assert.equal(init.redirect,"error");
    requests.push({path:u.pathname,key,idem,body});
    if(init.method==="GET"&&u.pathname==="/v1/payment_intents")return Response.json({object:"list",data:[]});
    if(init.method==="GET") {const i=intents.get(u.pathname.split("/").pop()!);return i&&i.key===key?Response.json(i):new Response(null,{status:404});}
    assert(idem);const cacheKey=key+":"+idem;
    if(replays.has(cacheKey))return Response.json(replays.get(cacheKey));
    if(u.pathname==="/v1/payment_intents") {
      const i:Intent={id:"pi_fixture_"+randomUUID().replaceAll("-",""),object:"payment_intent",amount:body.amount,currency:body.currency,status:"requires_payment_method",metadata:body.metadata,livemode:true,expires_at:body.expires_at,key};
      intents.set(i.id,i);replays.set(cacheKey,{...i});
      if(lost){lost=false;throw Error("simulated response loss");}return Response.json(i);
    }
    assert.equal(u.pathname,"/v1/checkout/sessions");assert.equal(intents.get(body.payment_intent)?.key,key);
    assert.equal(new URL(body.success_url).origin,"https://cafely.test");
    const result={object:"checkout_session",payment_intent:body.payment_intent,url:wrongUrl?"https://pay.wire.mn.evil.test/c/x":"https://pay.wire.mn/c/cs_"+body.payment_intent};
    if(!wrongUrl)replays.set(cacheKey,result);return Response.json(result);
  });
  return {intents,requests,loseReply:()=>{lost=true},badCheckout:(value:boolean)=>{wrongUrl=value}};
}
async function fixture(owner:string,total=9000,status="new") {
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES(?,?,'','',1)",[owner,`${owner}@example.test`]);
  const s=await createShop({name:owner,ownerId:owner,withSampleMenu:false}),id=randomUUID();
  await run("INSERT INTO food_orders VALUES(?,?,'1','2','','[]',?,'₮',?,?,?)",[id,s.id,total,status,Date.now(),Date.now()]);
  return {shop:s.id,id};
}
function sign(raw:Buffer,t=Math.floor(Date.now()/1000)) {return `t=${t},v1=${createHmac("sha256",secret).update(t+".").update(raw).digest("hex")}`;}

test("Wire guest payment is scoped, retry-safe, exact-amount verified and cannot double-charge",async()=>{
  const f=fakeWire();try{
    const a=await fixture("wire-a"),other=await fixture("wire-b");
    assert.equal(await p.startPayment(a.shop,a.id),null);
    assert.equal(await w.connectWireAccount(a.shop,platformKey),false,"platform fees key cannot collect cafe proceeds");
    assert(await w.connectWireAccount(a.shop,shopKey));
    assert(!(await get<{secret:string}>("SELECT secret FROM wire_accounts WHERE shop_id=?",[a.shop]))!.secret.includes(shopKey));
    await assert.rejects(w.connectWireAccount(other.shop,shopKey),/UNIQUE/);
    assert.equal(await p.startPayment(a.shop,other.id),null);
    f.loseReply();await assert.rejects(p.startPayment(a.shop,a.id),/response loss/);
    const [first,retry]=await Promise.all([p.startPayment(a.shop,a.id),p.startPayment(a.shop,a.id)]);
    assert(first?.checkoutUrl);assert.deepEqual(first,retry);assert.equal(f.intents.size,1);
    assert.equal(await w.disconnectWireAccount(a.shop),false,"unresolved payment pins merchant credentials");
    const i=[...f.intents.values()][0];assert.equal(i.amount,9000);assert.equal(i.key,shopKey);
    i.status="succeeded";i.amount=8999;await assert.rejects(w.settleWireOrder(a.shop,a.id,0),/mismatch/);
    assert.equal((await p.orderPayment(a.shop,a.id))?.paid,false);
    i.amount=9000;i.metadata={cafely_ref:"wrong"};await assert.rejects(w.settleWireOrder(a.shop,a.id,0),/mismatch/);
    i.metadata=f.requests.find(x=>x.path==="/v1/payment_intents"&&x.body.amount===9000)!.body.metadata as Record<string,string>;
    await Promise.all([w.settleWireOrder(a.shop,a.id,0),w.settleWireOrder(a.shop,a.id,0)]);
    assert((await p.orderPayment(a.shop,a.id))?.paid);assert((await p.paidOrders(a.shop)).has(a.id));assert.equal(await p.orderPayment(other.shop,a.id),null);assert.equal(f.intents.size,1);
    assert(await w.disconnectWireAccount(a.shop));
  }finally{mock.restoreAll();}
});

test("Wire plan settlement uses the platform project, verifies webhook signature and applies subscription once",async()=>{
  const f=fakeWire();try{
    const a=await fixture("wire-subscriber");
    assert(await b.buyPlan(a.shop,"basic"));assert(await b.buyPlan(a.shop,"basic"));
    assert.equal(await b.buyPlan(a.shop,"pro"),false,"one open plan checkout at a time");
    assert.equal(f.intents.size,1);
    const i=[...f.intents.values()][0];assert.equal(i.key,platformKey);assert.equal(i.amount,39000);
    const route=await import("../src/app/api/webhooks/wire/route");
    const payload=Buffer.from(JSON.stringify({type:"payment_intent.succeeded",data:{id:i.id,status:"succeeded",amount:39000,currency:"MNT"}}));
    const send=(signature:string,raw=payload)=>route.POST(new Request("https://cafely.test/api/webhooks/wire",{method:"POST",headers:{"WirePayment-Signature":signature},body:new Uint8Array(raw)}));
    assert.equal((await send("t=1,v1="+"00".repeat(32))).status,400);assert.equal(await b.subscription(a.shop),null);
    assert.equal((await send(sign(payload))).status,204);assert.equal(await b.subscription(a.shop),null,"signed hint still needs authenticated succeeded intent");
    i.status="succeeded";i.amount=1;assert.equal((await send(sign(payload))).status,503);assert.equal(await b.subscription(a.shop),null);
    i.amount=39000;assert.equal((await send(sign(payload))).status,204);
    const sub=await b.subscription(a.shop);assert.equal(sub?.plan,"basic");
    assert.equal((await send(sign(payload))).status,204);assert.deepEqual(await b.subscription(a.shop),sub);
    assert.equal(await b.buyPlan(a.shop,"basic"),false);
  }finally{mock.restoreAll();}
});

test("Wire canceled checkouts may be retried only after provider confirmation; hostile URLs and signatures rejected",async()=>{
  const f=fakeWire();try{
    const a=await fixture("wire-cancel");assert(await w.connectWireAccount(a.shop,"sk_live_fixture-cancel"));
    f.badCheckout(true);await assert.rejects(p.startPayment(a.shop,a.id));assert.equal(f.intents.size,1);
    f.badCheckout(false);assert((await p.startPayment(a.shop,a.id))?.checkoutUrl);assert.equal(f.intents.size,1);
    const i=[...f.intents.values()][0];i.status="canceled";await w.settleWireOrder(a.shop,a.id,0);assert.equal(await p.orderPayment(a.shop,a.id),null);
    assert((await p.startPayment(a.shop,a.id))?.checkoutUrl);assert.equal(f.intents.size,2);
    for(const url of ["http://pay.wire.mn/c/x","https://pay.wire.mn.evil.test/c/x","https://pay.wire.mn@evil.test/c/x","https://pay.wire.mn/evil"])assert(!safeCheckout(url));
    const raw=Buffer.from('{"type":"endpoint.verification"}');assert(verifyWireSignature(raw,sign(raw),secret));assert(!verifyWireSignature(Buffer.concat([raw,Buffer.from(" ")]),sign(raw),secret));assert(!verifyWireSignature(raw,sign(raw,Math.floor(Date.now()/1000)-600),secret));
  }finally{mock.restoreAll();}
});

test("A pending QPay request blocks new Wire merchant connection and credential changes",async()=>{
  const f=fakeWire();try{
    const a=await fixture("wire-qpay-claim");
    await p.saveAccount(a.shop,{username:"fixture",password:"fixture-pass",invoiceCode:"FIXTURE"});
    await run("INSERT INTO qpay_order_claims(order_id,shop_id) VALUES(?,?)",[a.id,a.shop]);
    await assert.rejects(p.saveAccount(a.shop,{username:"new",password:"new-pass",invoiceCode:"NEW"}),/Reconcile/);
    assert.equal(await w.connectWireAccount(a.shop,"sk_live_fixture-qpay-claim"),false);
    await run("DELETE FROM payment_accounts WHERE shop_id=?",[a.shop]); // simulate an operator error
    assert.equal(await w.connectWireAccount(a.shop,"sk_live_fixture-qpay-claim"),false);
    assert.equal(f.intents.size,0);
  }finally{mock.restoreAll();}
});
