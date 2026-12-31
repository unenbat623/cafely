// This controller runs from the trusted main workflow, not from the candidate artifact.
// Actual Cloudflare mutations are invoked only by the gated release workflow.
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const production = Object.freeze({
  account: "443e287f504a7a5e3157e2e63a6e98c3",
  name: "cafely",
  db: "a226af09-cf07-49fa-aa8d-d8ccc50a3bac",
  dbName: "cafely",
  bucket: "cafely-media",
  origin: "https://cafely.batbaatarunenbat20.workers.dev",
});
export const staging = Object.freeze({
  name: "cafely-release-staging", dbName: "cafely-release-staging",
  bucket: "cafely-release-staging-media", origin: "https://cafely-release-staging.batbaatarunenbat20.workers.dev",
});
const shaPattern = /^[0-9a-f]{40}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const planConfirmation = "DEPLOY CAFELY WITH WIRE DISABLED";
const isEmpty = value => value == null || (typeof value==="object" && Object.values(value).every(isEmpty));

export function releaseGate({ target, revision, mainSha, mainRef, confirmation, backupReference, stagingPassed }) {
  assert(shaPattern.test(revision), "Exact 40-character release SHA required");
  assert.equal(mainRef, "refs/heads/main", "Controller must run from main");
  assert(["staging", "production"].includes(target), "Unknown target");
  if (target === "production") {
    assert.equal(revision, mainSha, "Production is restricted to the workflow's exact main SHA");
    assert.equal(stagingPassed, true, "The same revision must pass hosted staging");
    assert.equal(confirmation, planConfirmation, "Production confirmation required");
    assert(/^[a-zA-Z0-9_.:/-]{6,150}$/.test(backupReference ?? ""), "Verified D1/R2 backup reference required (no secrets)");
  }
}

export function makeConfig(source, target, databaseId, revision) {
  assert(shaPattern.test(revision), "Invalid release SHA");
  assert(["staging", "production"].includes(target));
  assert.equal(source.account_id, production.account);
  assert.equal(source.name, production.name);
  assert.equal(source.main, "index.js");
  assert.equal(source.no_bundle, true);
  assert.equal(source.assets?.directory, "../client");
  assert.equal(source.assets?.binding, "ASSETS");
  assert.deepEqual(source.d1_databases, [{ binding: "DB", database_name: production.dbName, database_id: production.db, migrations_dir: "../../migrations" }]);
  assert.deepEqual(source.r2_buckets, [{ binding: "MEDIA", bucket_name: production.bucket }]);
  assert.deepEqual(source.images, { binding: "IMAGES" });
  assert.equal(source.vars?.SITE_URL, production.origin);
  assert.equal(source.vars?.SEED_DEMO, "0");
  assert.equal(source.vars?.GOOGLE_PHOTOS_MONTHLY, "0");
  assert(source.compatibility_flags.includes("nodejs_compat"));
  assert(source.compatibility_flags.includes("global_fetch_strictly_public"));
  // Reject silently dropped runtime variables/bindings. The bundle must match the known release architecture.
  assert.deepEqual(Object.keys(source.vars).sort(), ["GOOGLE_PHOTOS_MONTHLY","SEED_DEMO","SITE_URL"]);
  assert.deepEqual(source.send_email, [{name:"EMAIL"}]);
  for (const key of ["routes","triggers","kv_namespaces","queues","services","durable_objects","hyperdrive","workflows","dispatch_namespaces"])
    assert(isEmpty(source[key]), "Unexpected binding/route: " + key);
  assert(uuidPattern.test(databaseId));
  const selected = target === "production" ? production : staging;
  if (target === "production") assert.equal(databaseId, production.db);
  else assert.notEqual(databaseId, production.db, "Never use production D1 in staging");

  return {
    name: selected.name, account_id: production.account, main: source.main,
    compatibility_date: source.compatibility_date, compatibility_flags: source.compatibility_flags,
    workers_dev: true, no_bundle: true, rules: source.rules,
    assets: source.assets, images: source.images,
    d1_databases: [{ binding: "DB", database_name: selected.dbName, database_id: databaseId, migrations_dir: "../../migrations" }],
    r2_buckets: [{ binding: "MEDIA", bucket_name: selected.bucket }],
    ...(target === "production" ? {send_email:source.send_email} : {}),
    observability: source.observability, upload_source_maps: source.upload_source_maps === true,
    vars: { SITE_URL: selected.origin, SEED_DEMO:"0", GOOGLE_PHOTOS_MONTHLY:"0",
      WIRE_BILLING_ENABLED:"0", WIRE_SHOPS_ENABLED:"0" },
  };
}

const token = () => {
  assert(process.env.CLOUDFLARE_API_TOKEN, "Missing protected environment deployment secret");
  return process.env.CLOUDFLARE_API_TOKEN;
};

async function api(path, {method="GET",body,missing=false}={}) {
  const response=await fetch("https://api.cloudflare.com/client/v4/accounts/"+production.account+path, {
    method, headers:{Authorization:"Bearer "+token(), "Content-Type":"application/json"}, redirect:"error",
    ...(body ? {body:JSON.stringify(body)} : {}), signal:AbortSignal.timeout(30000)
  });
  if (missing && response.status===404) return null;
  // Log only the HTTP verb and the endpoint path, never headers, query values, or response bodies.
  const operation=method+" Cloudflare API "+path.split("?")[0];
  assert(response.ok, operation+" failed (HTTP "+response.status+")");
  const data=await response.json();
  assert.equal(data.success,true,operation+" returned an unsuccessful result");
  return data.result;
}

// Bucket-scoped R2 credentials authenticate through S3 SigV4, never the Cloudflare REST API.
// https://developers.cloudflare.com/r2/platform/troubleshooting/#object-level-api-tokens-fail-against-the-rest-api
/**
 * @param {string} action
 * @param {{key?:string,file?:string}} [object]
 * @param {(executable:string,args:string[],options:{encoding:"utf8",timeout:number,env:Record<string,string>})=>{status:number|null,stdout?:string,stderr?:string,error?:Error}} [execute]
 * @param {Record<string,string|undefined>} [env]
 */
export function stagingS3(action, {key,file}={}, execute=spawnSync, env=process.env) {
  assert(["list-objects-v2","put-object","delete-object"].includes(action),"Unsupported staging S3 operation");
  const access=env.CLOUDFLARE_STAGING_R2_ACCESS_KEY_ID, secret=env.CLOUDFLARE_STAGING_R2_SECRET_ACCESS_KEY;
  assert(access && secret,"Missing protected staging R2 S3 credentials");
  const args=["s3api",action,"--bucket",staging.bucket,"--endpoint-url",
    "https://"+production.account+".r2.cloudflarestorage.com","--region","auto","--output","json","--no-cli-pager"];
  if(action==="list-objects-v2") {
    assert(key===undefined && file===undefined,"Unexpected list arguments");
    args.push("--prefix","uploads/release-smoke/","--max-keys","1","--no-paginate");
  } else {
    assert(/^uploads\/release-smoke\/[a-f0-9]{20}\.webp$/.test(key??""),"Refuse non-fixture R2 object");
    args.push("--key",key);
    if(action==="put-object") {
      assert(typeof file==="string" && file.length>0,"Missing smoke fixture file");
      args.push("--body",file,"--content-type","image/webp");
    } else assert(file===undefined,"Unexpected delete file");
  }
  // Only the S3 process receives S3 auth; never pass the deployment token or ambient AWS profiles.
  const childEnv={PATH:env.PATH??"",HOME:env.HOME??"/tmp",LANG:"C.UTF-8",
    AWS_ACCESS_KEY_ID:access,AWS_SECRET_ACCESS_KEY:secret,AWS_DEFAULT_REGION:"auto",
    AWS_CONFIG_FILE:"/dev/null",AWS_SHARED_CREDENTIALS_FILE:"/dev/null",AWS_EC2_METADATA_DISABLED:"true",
    AWS_PAGER:"",AWS_CLI_AUTO_PROMPT:"off",AWS_REQUEST_CHECKSUM_CALCULATION:"when_required",
    AWS_RESPONSE_CHECKSUM_VALIDATION:"when_required",AWS_MAX_ATTEMPTS:"2"};
  const result=execute("aws",args,{encoding:"utf8",timeout:90000,env:childEnv});
  // Do not print subprocess stdout/stderr or request headers; they can contain credentials or object metadata.
  assert(!result.error && result.status===0,"Staging R2 S3 "+action+" failed; check scoped credentials and AWS CLI availability");
  if(action==="delete-object") return;
  let data;
  try {data=JSON.parse(result.stdout)} catch {throw Error("Invalid staging R2 S3 response")}
  if(action==="list-objects-v2") assert(data?.Name===staging.bucket,"Staging R2 bucket identity differs");
  else assert(typeof data?.ETag==="string" && data.ETag.length>0,"Missing R2 fixture ETag");
}

export async function stagingResources(provision, request=api, s3=stagingS3) {
  const rows=await request("/d1/database?name="+encodeURIComponent(staging.dbName));
  assert(Array.isArray(rows),"Invalid D1 list");
  const matches=rows.filter(x=>x.name===staging.dbName);
  assert(matches.length<=1,"Ambiguous staging D1");
  let db=matches[0];
  if(!db) {
    assert(provision,"Staging D1 not found; authorize creation with provision_staging");
    db=await request("/d1/database",{method:"POST",body:{name:staging.dbName}});
  }
  assert.equal(db.name,staging.dbName); assert(uuidPattern.test(db.uuid)); assert.notEqual(db.uuid,production.db,"Never use production D1 in staging");
  const bucketPath="/r2/buckets/"+staging.bucket;
  if (provision) {
    // Provisioning is explicitly authorized and needs bucket-management permissions.
    let bucket=await request(bucketPath,{missing:true});
    if (!bucket) bucket=await request("/r2/buckets",{method:"POST",body:{name:staging.bucket}});
    assert.equal(bucket.name,staging.bucket);
  }
  // List only the synthetic prefix via S3, not REST; verify before migration or deploy.
  // For provisioning, the operator must also arrange scoped S3 credentials for the new bucket.
  s3("list-objects-v2");
  const worker=await request("/workers/scripts/"+staging.name+"/settings",{missing:true});
  if(!worker) assert(provision,"Staging Worker does not exist; authorize creation with provision_staging");
  // If a staging Worker already exists, refuse to repurpose production bindings.
  if(worker) {
    assert(Array.isArray(worker.bindings),"Cannot verify existing staging Worker bindings");
    for(const binding of worker.bindings) {
      if(binding.name==="DB") assert.equal(binding.id,db.uuid,"Staging Worker DB binding differs");
      if(binding.name==="MEDIA") assert.equal(binding.bucket_name,staging.bucket,"Staging Worker R2 binding differs");
      assert(binding.name!=="WIRE_API_KEY","Refuse staging Worker with live Wire API credential");
    }
  }
  console.log("PASS isolated staging resource identity");
  return db.uuid;
}

function wrangler(args, {input,quiet=false}={}) {
  const executable=resolve("node_modules/.bin/wrangler");
  const result=spawnSync(executable,args,{encoding:"utf8",input,timeout:12*60*1000,
    env:{...process.env,CLOUDFLARE_STAGING_R2_ACCESS_KEY_ID:"",CLOUDFLARE_STAGING_R2_SECRET_ACCESS_KEY:"",
      CI:"true",WRANGLER_SEND_METRICS:"false",CLOUDFLARE_API_TOKEN:token(),CLOUDFLARE_ACCOUNT_ID:production.account}});
  if(result.error || result.status!==0) {
    // Do not print CLI output from secret commands; it can contain sensitive data.
    if(!quiet && result.stderr) console.error(result.stderr.replaceAll(token(),"[REDACTED]"));
    throw Error("Wrangler failed: "+args.slice(0,3).join(" "));
  }
  if(!quiet && result.stdout) console.log(result.stdout.replaceAll(token(),"[REDACTED]"));
  return result.stdout;
}

async function http(origin, path, init={}) {
  const res=await fetch(origin+path,{...init,redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(30000)});
  return res;
}

async function hostedSmoke(origin, {wire=false,secret,stage=false}={}) {
  // Retry health during normal Worker propagation; no live payment calls.
  let health;
  for(let i=0;i<6;i++) {
    try {const r=await http(origin,"/api/health"); if(r.status===200 && (await r.json()).database==="ready"){health=true;break;}}catch {}
    await new Promise(r=>setTimeout(r,5000));
  }
  assert(health,"Hosted D1 health failed");
  for(const [path,expected] of [["/",200],["/business",200],["/robots.txt",200],["/sitemap.xml",200],["/admin/maps",404]]) {
    assert.equal((await http(origin,path)).status,expected,path);
  }
  const sitemap=await http(origin,"/sitemap.xml");
  assert((await sitemap.text()).includes(origin),"Hosted canonical URL mismatch");
  if(wire) {
    const raw=JSON.stringify({type:"endpoint.verification"});
    const t=Math.floor(Date.now()/1000);
    const send=signature=>http(origin,"/api/webhooks/wire",{method:"POST",headers:{"Content-Type":"application/json","WirePayment-Signature":signature},body:raw});
    assert.equal((await send("t="+t+",v1="+"00".repeat(32))).status,400,"Reject unsigned webhook");
    if (stage) {
      assert(secret,"Synthetic staging secret required");
      const h=createHmac("sha256",secret).update(t+"."+raw).digest("hex");
      assert.equal((await send("t="+t+",v1="+h)).status,204,"Accept authenticated synthetic ping");
    }
  }
  console.log("PASS hosted health, public routes, anonymous access and webhook checks");
}

async function run() {
  const { RELEASE_TARGET:target, RELEASE_SHA:revision, GITHUB_SHA:mainSha, GITHUB_REF:mainRef,
    PRODUCTION_CONFIRMATION:confirmation, BACKUP_REFERENCE:backupReference, STAGING_PASSED:stagingPassed,
    PROVISION_STAGING:provision }=process.env;
  releaseGate({target,revision,mainSha,mainRef,confirmation,backupReference,stagingPassed:stagingPassed==="true"});
  token();
  const root=resolve("release"), configPath=join(root,"dist/server/wrangler.release.json");
  const manifest=JSON.parse(readFileSync(join(root,"release-manifest.json"),"utf8"));
  assert.equal(manifest.sha,revision,"Artifact SHA mismatch");
  const source=JSON.parse(readFileSync(join(root,"dist/server/wrangler.json"),"utf8"));
  const migrations=readdirSync(join(root,"migrations")).filter(x=>x.endsWith(".sql")).sort();
  assert(migrations.length>=4,"Incomplete migrations");
  const wire=migrations.includes("0005_wire_payments.sql");
  const isStage=target==="staging", selected=isStage?staging:production;
  let db=production.db;
  if(isStage) db=await stagingResources(provision==="true");
  // The production branch is intentionally unable to provision or change R2 resources.
  if(!isStage) {
    const verified=await api("/d1/database/"+production.db);
    assert.equal(verified.uuid,production.db); assert.equal(verified.name,production.dbName);
    const bucket=await api("/r2/buckets/"+production.bucket);
    assert.equal(bucket.name,production.bucket);
  }
  writeFileSync(configPath,JSON.stringify(makeConfig(source,target,db,revision),null,2)+"\n");
  const cfg=["--config",configPath];
  if(!isStage) {
    // Never silently turn off an already-live Wire checkout.
    const settings=await api("/workers/scripts/"+production.name+"/settings");
    assert(Array.isArray(settings.bindings),"Cannot verify production settings");
    for(const binding of settings.bindings) {
      if(["WIRE_BILLING_ENABLED","WIRE_SHOPS_ENABLED"].includes(binding.name)) {
        assert.equal(binding.type,"plain_text","Cannot verify Wire flag state");
        assert(binding.text==="0" || binding.text==="","Wire checkout is already active; use a separately approved release plan");
      }
    }
    // Guard against missing production signing and API secrets.
    if(wire) {
      const names=JSON.parse(wrangler(["secret","list",...cfg],{quiet:true})).map(x=>x.name);
      assert(names.includes("WIRE_API_KEY") && names.includes("WIRE_WEBHOOK_SECRET"),"Both Wire Worker secrets must be installed");
    }
    const {bookmark}=await api("/d1/database/"+db+"/time_travel/bookmark");
    assert(typeof bookmark==="string" && bookmark.length>10,"No D1 Time Travel bookmark");
    const before=await api("/workers/scripts/"+production.name+"/deployments");
    const prev=before.deployments?.[0]?.id ?? before[0]?.id;
    assert(typeof prev==="string" && prev.length>0,"Cannot record previous deployment");
    const summary=process.env.GITHUB_STEP_SUMMARY;
    if(summary) {
      const {appendFileSync}=await import("node:fs");
      appendFileSync(summary,"\n### Pre-deploy recovery references\n- D1 bookmark: `"+bookmark+"`\n- Previous Worker deployment: `"+prev+"`\n- Operator backup: `"+backupReference+"`\n");
    }
    console.log("PASS production identity, secrets and recovery references");
  }
  wrangler(["d1","migrations","list",selected.dbName,"--remote",...cfg]);
  wrangler(["d1","migrations","apply",selected.dbName,"--remote",...cfg]);
  wrangler(["d1","migrations","list",selected.dbName,"--remote",...cfg]);
  wrangler(["deploy",...cfg,"--autoconfig=false",...(!isStage?["--keep-vars"]:[])]);
  if(isStage && wire) {
    // Synthetic, unique credential; never pull the production Wire signing secret.
    const secret="whsec_"+randomBytes(32).toString("hex");
    wrangler(["secret","put","WIRE_WEBHOOK_SECRET",...cfg],{input:secret,quiet:true});
    await hostedSmoke(selected.origin,{wire,secret,stage:true});
  } else await hostedSmoke(selected.origin,{wire,stage:false});
  // Store a small synthetic object and retrieve its bytes via the staging Worker.
  if(isStage) {
    const temp=mkdtempSync(join(tmpdir(),"cafely-stage-"));
    const key="uploads/release-smoke/"+randomBytes(10).toString("hex")+".webp";
    const bytes=Buffer.from("cafely-isolated-release-"+revision);
    let attempted=false;
    try {
      const file=join(temp,"fixture.webp");writeFileSync(file,bytes);
      attempted=true;
      stagingS3("put-object",{key,file});
      const r=await http(selected.origin,"/"+key);
      assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
      console.log("PASS hosted staging R2 read/write");
    } finally {
      rmSync(temp,{recursive:true,force:true});
      // Remove only this randomly named staging fixture, never production content.
      if(attempted) stagingS3("delete-object",{key});
    }
  }
  console.log("PASS "+target+" release "+revision+"; Wire checkout flags remain disabled");
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  run().catch(e=>{console.error("Release stopped: "+e.message);process.exitCode=1;});
