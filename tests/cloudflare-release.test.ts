import test from "node:test";
import assert from "node:assert/strict";
// Controller has no Cloudflare side effects on import.
import { makeConfig, releaseGate, production, staging, stagingResources, stagingS3 } from "../scripts/cloudflare-release.mjs";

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

test("pre-provisioned staging uses scoped S3 and never REST R2 or provisioning",async()=>{
  const paths:string[]=[], s3Calls:string[]=[];
  const request=async(path:string, options?:{method?:string})=>{
    paths.push(path);
    assert.notEqual(options?.method,"POST");
    if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:stageId}];
    if(path===`/workers/scripts/${staging.name}/settings`) return {bindings:[]};
    throw Error("Unexpected endpoint "+path);
  };
  assert.equal(await stagingResources(false,request,(action:string)=>s3Calls.push(action)),stageId);
  assert.deepEqual(paths,[`/d1/database?name=${staging.dbName}`,`/workers/scripts/${staging.name}/settings`]);
  assert.deepEqual(s3Calls,["list-objects-v2"]);
});

test("pre-provisioned staging fails closed on S3 denial",async()=>{
  const paths:string[]=[];
  const request=async(path:string)=>{
    paths.push(path);
    if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:stageId}];
    throw Error("Unexpected endpoint "+path);
  };
  await assert.rejects(()=>stagingResources(false,request,()=>{throw Error("S3 denied")}),/S3 denied/);
  assert.equal(paths.length,1);
});

test("R2 S3 uses fixed staging bucket, fixture prefix, and separated credentials",()=>{
  const calls:Array<{executable:string,args:string[],env:Record<string,string>}>=[], fakeEnv={
    PATH:"/bin",HOME:"/tmp",CLOUDFLARE_API_TOKEN:"deployment-token-not-for-s3",
    CLOUDFLARE_STAGING_R2_ACCESS_KEY_ID:"dummy-id",CLOUDFLARE_STAGING_R2_SECRET_ACCESS_KEY:"dummy-secret",
    AWS_PROFILE:"wrong-account",AWS_ACCESS_KEY_ID:"wrong-access",AWS_SECRET_ACCESS_KEY:"wrong-secret"};
  const execute=(executable:string,args:string[],options:{env:Record<string,string>})=>{
    calls.push({executable,args,env:options.env});
    return {status:0,stdout:JSON.stringify(args.includes("list-objects-v2")?{Name:staging.bucket}:{ETag:"fixture"})};
  };
  const key="uploads/release-smoke/"+"a".repeat(20)+".webp";
  stagingS3("list-objects-v2",{},execute,fakeEnv);
  stagingS3("put-object",{key,file:"/tmp/fixture"},execute,fakeEnv);
  stagingS3("delete-object",{key},execute,fakeEnv);
  assert.equal(calls.length,3);
  for(const call of calls) {
    assert.equal(call.executable,"aws");
    assert.equal(call.args[call.args.indexOf("--bucket")+1],staging.bucket);
    assert.equal(call.args[call.args.indexOf("--endpoint-url")+1],`https://${production.account}.r2.cloudflarestorage.com`);
    assert.equal(call.env.AWS_ACCESS_KEY_ID,"dummy-id");assert.equal(call.env.AWS_SECRET_ACCESS_KEY,"dummy-secret");
    assert(!("CLOUDFLARE_API_TOKEN" in call.env));assert(!("AWS_PROFILE" in call.env));
  }
  assert(calls[0].args.includes("uploads/release-smoke/"));assert(calls[0].args.includes("--no-paginate"));
  assert.throws(()=>stagingS3("put-object",{key:"uploads/production.jpg",file:"/tmp/a"},execute,fakeEnv),/non-fixture/);
  assert.throws(()=>stagingS3("list-objects-v2",{},execute,{}),/Missing protected/);
  assert.throws(()=>stagingS3("list-objects-v2",{},()=>({status:1,stderr:"not-for-logs"}),fakeEnv),/S3 list-objects-v2 failed/);
  assert.throws(()=>stagingS3("list-objects-v2",{},()=>({status:0,stdout:JSON.stringify({Name:production.bucket})}),fakeEnv),/identity differs/);
  assert.throws(()=>stagingS3("list-objects-v2",{},()=>({status:0,stdout:"not JSON"}),fakeEnv),/Invalid staging R2/);
});

test("staging still refuses production D1, production R2 binding and live Wire keys",async()=>{
  for(const [id,bindings,expected] of [[production.db,[],/production D1/],[stageId,[{name:"MEDIA",bucket_name:production.bucket}],/Staging Worker R2 binding differs/],[stageId,[{name:"WIRE_API_KEY",type:"secret_text"}],/live Wire API credential/]] as const) {
    const request=async(path:string)=>{
      if(path.startsWith("/d1/database?")) return [{name:staging.dbName,uuid:id}];
      return {bindings};
    };
    await assert.rejects(()=>stagingResources(false,request,()=>{}),expected);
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
  const s3Calls:string[]=[];
  assert.equal(await stagingResources(true,request,(action:string)=>s3Calls.push(action)),stageId);
  assert.deepEqual(s3Calls,["list-objects-v2"]);
  assert(calls.some(([path,method])=>path==="/r2/buckets"&&method==="POST"));
});
