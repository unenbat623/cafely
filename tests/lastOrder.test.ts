import test from "node:test";
import assert from "node:assert/strict";
import { forgetOrder,lastOrder,markOrderSeen,rememberOrder } from "../src/lib/lastOrder";

test("pending order recovery preserves original payload and ignores older ticket visits",()=>{
  const store=new Map<string,string>();
  Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{
    setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,
    removeItem:(k:string)=>store.delete(k)
  }});
  try {
    const original={id:crypto.randomUUID(),destination:"5",note:"",currency:"₮",items:[{id:"a",qty:1,price:500}]};
    assert(rememberOrder("shop",original.id,true,original));
    markOrderSeen("shop",crypto.randomUUID());
    assert.deepEqual(lastOrder("shop")?.request,original);
    assert.equal(lastOrder("shop")?.pending,true);
    assert.equal(lastOrder("other"),null);
    markOrderSeen("shop",original.id);
    assert.equal(lastOrder("shop")?.pending,false);
    assert.equal(lastOrder("shop")?.request,undefined);
    forgetOrder("shop",original.id);
    assert.equal(lastOrder("shop"),null);
    Object.defineProperty(globalThis,"sessionStorage",{configurable:true,value:{setItem(){throw Error("disabled");}}});
    assert.equal(rememberOrder("shop",original.id,true,original),false);
  } finally { delete (globalThis as unknown as Record<string,unknown>).sessionStorage; }
});
