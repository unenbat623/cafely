import test from "node:test";
import assert from "node:assert/strict";
// Controller has no Cloudflare side effects on import.
import { makeConfig, releaseGate, production, staging, stagingResources } from "../scripts/cloudflare-release.mjs";

const sha = "a".repeat(40), other = "b".repeat(40), stageId="11111111-2222-3333-4444-555555555555";
const source = {
  account_id:production.account,name:production.name,main:"index.js",no_bundle:true,
  assets:{binding:"ASSETS",directory:"../client",not_found_handling:"none"},images:{binding:"IMAGES"},
  d1_databases:[{binding:"DB",database_name:production.dbName,database_id:production.db,migrations_dir:"../../migrations"}],
  r2_buckets:[{binding:"MEDIA",bucket_name:production.bucket}],
  send_email:[{name:"EMAIL"}],
  vars:{SITE_URL:production.origin,SEED_DEMO:"0",GOOGLE_PHOTOS_MONTHLY:"0"},
  compatibility_flags:["nodejs_compat","global_fetch_strictly_public"],compatibility_date:"2026-12-01",
  rules:[{type:"ESModule",globs:["**/*.js"]}],observability:{enabled:true},
  triggers:{},durable_objects:{bindings:[]},queues:{producers:[],consumers:[]},
};

test("staging config cannot point to production DB, email or payment credentials",()=>{
  const c=makeConfig(source,"staging",stageId,sha);
  assert.equal(c.name,staging.name);assert.equal(c.d1_databases[0].database_id,stageId);
  assert.equal(c.r2_buckets[0].bucket_name,staging.bucket);assert.equal(c.vars.SITE_URL,staging.origin);
  assert.equal(c.vars.WIRE_BILLING_ENABLED,"0");assert.equal(c.vars.WIRE_SHOPS_ENABLED,"0");
  assert(!("send_email" in c));assert(!("WIRE_API_KEY" in c.vars));assert(!("CREDENTIAL_KEY" in c.vars));
  assert.throws(()=>makeConfig(source,"staging",production.db,sha),/production D1/);
  assert.throws(()=>makeConfig({...source,account_id:"other"},"staging",stageId,sha));
  assert.throws(()=>makeConfig({...source,vars:{...source.vars,WIRE_API_KEY:"fake"}},"staging",stageId,sha));
  assert.throws(()=>makeConfig({...source,routes:[{pattern:"unrelated.example"}]},"staging",stageId,sha));
});

test("production deploy requires main SHA, hosted staging, explicit backup and confirmation",()=>{
  const valid={target:"production",revision:sha,mainSha:sha,mainRef:"refs/heads/main",
    confirmation:"DEPLOY CAFELY WITH WIRE DISABLED",backupReference:"matched-backup-2026",stagingPassed:true};
  assert.doesNotThrow(()=>releaseGate(valid));
  for(const patch of [{revision:other},{mainRef:"refs/heads/feature"},{stagingPassed:false},{backupReference:""},{confirmation:"yes"},{target:"unknown"},{revision:"main"}])
    assert.throws(()=>releaseGate({...valid,...patch}));
  const c=makeConfig(source,"production",production.db,sha);
  assert.equal(c.vars.WIRE_BILLING_ENABLED,"0");assert.equal(c.vars.WIRE_SHOPS_ENABLED,"0");
  assert.equal(c.d1_databases[0].database_id,production.db);assert.equal(c.r2_buckets[0].bucket_name,production.bucket);
  assert.deepEqual(c.send_email,[{name:"EMAIL"}]);
  assert.throws(()=>makeConfig(source,"production",stageId,sha));
  assert.doesNotThrow(()=>releaseGate({...valid,target:"staging",revision:other,stagingPassed:false,confirmation:"",backupReference:""}));
});

test("pre-provisioned staging uses bucket-scoped object access and never provisions",async()=>{
  const paths:string[]=[];
  const request=async(path:string, options?:{method?:string})=>{
    paths.push(path);
    assert.notEqual(options?.method,"POST");
    if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:stageId}];
    if(path===`/r2/buckets/${staging.bucket}/objects?prefix=uploads%2Frelease-smoke%2F&per_page=1`) return [];
    if(path===`/workers/scripts/${staging.name}/settings`) return {bindings:[]};
    throw Error("Unexpected endpoint "+path);
  };
  assert.equal(await stagingResources(false,request),stageId);
  assert.deepEqual(paths,[`/d1/database?name=${staging.dbName}`,`/r2/buckets/${staging.bucket}/objects?prefix=uploads%2Frelease-smoke%2F&per_page=1`,`/workers/scripts/${staging.name}/settings`]);
});

test("pre-provisioned staging fails closed on R2 denial or malformed response",async()=>{
  for(const result of [null,{},new Error("HTTP 403")]) {
    const paths:string[]=[];
    const request=async(path:string)=>{
      paths.push(path);
      if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:stageId}];
      if(result instanceof Error) throw result;
      return result;
    };
    await assert.rejects(()=>stagingResources(false,request),/HTTP 403|Invalid staging R2/);
    assert.equal(paths.length,2);
  }
});

test("staging still refuses production D1, production R2 binding and live Wire keys",async()=>{
  for(const [id,bindings,expected] of [[production.db,[],/production D1/],[stageId,[{name:"MEDIA",bucket_name:production.bucket}],/Staging Worker R2 binding differs/],[stageId,[{name:"WIRE_API_KEY",type:"secret_text"}],/live Wire API credential/]] as const) {
    const request=async(path:string)=>{
      if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:id}];
      if(path.includes("/objects?")) return [];
      return {bindings};
    };
    await assert.rejects(()=>stagingResources(false,request),expected);
  }
});

test("authorized provisioning retains exact-name bucket metadata and creation checks",async()=>{
  const calls:Array<[string,string|undefined]>=[];
  const request=async(path:string,options?:{method?:string,body?:unknown})=>{
    calls.push([path,options?.method]);
    if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:stageId}];
    if(path===`/r2/buckets/${staging.bucket}`) return null;
    if(path==="/r2/buckets"&&options?.method==="POST") {
      assert.deepEqual(options.body,{name:staging.bucket});
      return {name:staging.bucket};
    }
    if(path===`/workers/scripts/${staging.name}/settings`) return null;
    throw Error("Unexpected endpoint "+path);
  };
  assert.equal(await stagingResources(true,request),stageId);
  assert(calls.some(([path,method])=>path==="/r2/buckets"&&method==="POST"));
});
