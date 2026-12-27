import test from "node:test";
import assert from "node:assert/strict";
import {run} from "../src/lib/db";
import {createShop} from "../src/lib/shops";
import {ordersFor,placeOrder,progress,setAccepting,receipt,OrderConflictError} from "../src/lib/orders";
process.env.DATABASE_FILE=":memory:";
delete process.env.TURSO_DATABASE_URL;
delete process.env.VERCEL;
process.env.SEED_DEMO="0";

test("food orders use live prices, enforce ownership and prevent duplicate or stale transitions",async()=>{
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('food','food','','',1)");
  const {id}=await createShop({name:"Food Test",ownerId:"food",withSampleMenu:false});
  await run("INSERT INTO categories(id,shop_id,name) VALUES('cat',?,'Coffee')",[id]);
  await run("INSERT INTO items(id,shop_id,category_id,name,price) VALUES('a',?,'cat','Mocha',8000)",[id]);
  const item={id:"a",qty:2,price:8000};
  const input={id:crypto.randomUUID(),items:[item],currency:"₮",note:"",destination:"3"};
  const rejected={...input,id:crypto.randomUUID()};
  assert.equal(await placeOrder(id,rejected),undefined);
  await setAccepting(id,true);
  assert.equal(await placeOrder(id,rejected),undefined,"rejected UUID cannot later become a real order");
  assert.equal(await placeOrder(id,{...input,id:crypto.randomUUID(),items:[{...item,price:1}]}),undefined);
  await assert.rejects(placeOrder(id,{...input,items:[item,item]}));
  await assert.rejects(placeOrder(id,{...input,items:[{...item,qty:-1}]}));
  await run("UPDATE categories SET visible=0");
  assert.equal(await placeOrder(id,{...input,id:crypto.randomUUID()}),undefined);
  await run("UPDATE categories SET visible=1");
  await run("UPDATE items SET available=0");
  assert.equal(await placeOrder(id,{...input,id:crypto.randomUUID()}),undefined);
  await run("UPDATE items SET available=1");
  const [first,retry]=await Promise.all([placeOrder(id,input),placeOrder(id,input)]);
  assert.equal(first?.total,16000);
  assert.equal(Object.getPrototypeOf(first!),Object.prototype);
  assert.deepEqual(first,retry);
  for(const changed of [{destination:"4"},{note:"wrong"},{currency:"USD"},{items:[{...item,price:1}]},{items:[{...item,qty:3}]}])
    await assert.rejects(placeOrder(id,{...input,...changed}),OrderConflictError);
  await run("UPDATE items SET price=9000 WHERE id='a'");
  assert.deepEqual(await placeOrder(id,input),first,"replay uses the immutable snapshot");
  await run("UPDATE items SET price=8000 WHERE id='a'");
  await setAccepting(id,false);
  assert.deepEqual(await placeOrder(id,input),first,"replay works even when ordering is paused");
  await setAccepting(id,true);
  assert.equal(first?.ticket,"1");
  assert.equal(first?.destination,"3");
  assert.deepEqual(first?.lines,[{id:"a",name:"Mocha",price:8000,qty:2}]);
  assert.equal((await ordersFor(id)).length,1);
  // Different guests ordering at the same moment still get distinct, short numbers.
  const others=await Promise.all([1,2,3].map(()=>placeOrder(id,{...input,id:crypto.randomUUID(),destination:"pickup"})));
  assert.deepEqual(others.map(o=>o?.ticket).sort(),["2","3","4"]);
  for (const batch of [10,50,100]) {
    const concurrent=await Promise.all(Array.from({length:batch},()=>placeOrder(id,{...input,id:crypto.randomUUID()})));
    assert.equal(concurrent.filter(Boolean).length,batch);
    assert.equal(new Set(concurrent.map(o=>o?.ticket)).size,batch);
  }
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('other','other','','',1)");
  const other=await createShop({name:"Other Shop",ownerId:"other",withSampleMenu:false});
  await setAccepting(other.id,true);
  assert.equal(await placeOrder(other.id,{...input,id:crypto.randomUUID()}),undefined);
  assert.equal(await receipt(other.id,input.id),undefined);
  await run("DELETE FROM food_orders WHERE id<>?",[input.id]);
  assert.equal(await receipt("another",input.id),undefined);
  await progress("another",input.id,"new","cooking");
  await progress(id,input.id,"new","done");
  assert.equal((await receipt(id,input.id))?.status,"new");
  await progress(id,input.id,"new","cooking");
  await progress(id,input.id,"new","cancelled");
  assert.equal((await receipt(id,input.id))?.status,"cooking");
  await run("DELETE FROM items");
  assert.equal((await ordersFor(id))[0].lines[0].name,"Mocha");
});

import {allowFoodAttempt} from "../src/lib/orderRate";
test("rate limits are stable across order IDs, shop and destination scopes",async()=>{
  const now=Date.now();
  for(let i=0;i<15;i++) assert(await allowFoodAttempt("rate1","2","guest1","ip1",now));
  assert.equal(await allowFoodAttempt("rate1","3","guest1","ip2",now),false);
  assert(await allowFoodAttempt("rate2","2","guest1","ip1",now));
  for(let i=0;i<15;i++) assert(await allowFoodAttempt("rate1","2","guest"+i+"b","ip"+i+"b",now));
  assert.equal(await allowFoodAttempt("rate1","2","new-guest","new-ip",now),false);
  assert(await allowFoodAttempt("rate1","3","new-guest","new-ip",now));
  assert(await allowFoodAttempt("rate1","2","guest1","ip1",now+300_001));
  for(let i=0;i<60;i++) assert(await allowFoodAttempt("rate3",String(i+1),"guest"+i,"one-ip",now));
  assert.equal(await allowFoodAttempt("rate3","999","new-guest","one-ip",now),false);
});

import {upsertItem,getItem} from "../src/lib/data";
import {itemSchema} from "../src/lib/types";
test("options are priced by the server and required choices are enforced",async()=>{
  await run("INSERT INTO users(id,email,salt,hash,created_at) VALUES('opt','opt','','',1)");
  const {id}=await createShop({name:"Option Test",ownerId:"opt",withSampleMenu:false});
  await run("INSERT INTO categories(id,shop_id,name) VALUES('optcat',?,'Coffee')",[id]);
  await setAccepting(id,true);
  const latte=itemSchema.parse({id:"latte",categoryId:"optcat",name:"Латте",nameEn:"Latte",price:8000,options:[
    {id:"size",name:"Хэмжээ",type:"one",choices:[{id:"s",name:"Жижиг"},{id:"l",name:"Том",nameEn:"Large",price:2000}]},
    {id:"add",name:"Нэмэлт",type:"many",choices:[{id:"shot",name:"Шот",price:1500}]}]});
  await upsertItem(id,latte);
  assert.equal((await getItem(id,"latte"))?.options[0].choices[1].price,2000);
  const order=(items:object[])=>placeOrder(id,{id:crypto.randomUUID(),items,currency:"₮",note:"",destination:"1"});
  const line={id:"latte",qty:1};
  assert.equal(await order([{...line,price:8000}]),undefined,"size is required");
  assert.equal(await order([{...line,price:8000,options:["s","l"]}]),undefined);
  assert.equal(await order([{...line,price:8000,options:["s","fake"]}]),undefined);
  assert.equal(await order([{...line,price:8000,options:["l"]}]),undefined,"client cannot skip the surcharge");
  const saved=await order([{...line,price:11500,options:["l","shot"]},{...line,qty:2,price:8000,options:["s"]}]);
  assert.equal(saved?.total,27500);
  assert.deepEqual(saved?.lines[0],{id:"latte",name:"Латте",price:11500,qty:1,nameEn:"Latte",options:["l","shot"],detail:"Том, Шот",detailEn:"Large, Шот"});
  await assert.rejects(order([{...line,price:11500,options:["l","shot"]},{...line,price:11500,options:["shot","l"]}]));
  await upsertItem(id,{...latte,options:[]});
  assert.equal(await order([{...line,price:8000,options:["s"]}]),undefined);
  assert.equal((await order([{...line,price:8000}]))?.total,8000);
});
