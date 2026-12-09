import test from "node:test";
import assert from "node:assert/strict";
import {stat} from 'node:fs/promises';
import recording from '../public/audio/recording.json' with {type:'json'};
import { handleRequest, SceneQuota, LIMITS } from "../worker.mjs";

const host = "https://classroom.example";
const sample = { scene: "D09", phase:"route", theme: "orange", text: "餐洒了，我先问店里。" };
const post = (body, opts = {}) => new Request(host + "/api/scene", {
  method: "POST", headers: { "Content-Type": "application/json", ...opts }, body: JSON.stringify(body),
});
const online = (overrides = {}) => ({
  OPENAI_API_KEY: "test-value", OPENAI_MODEL: "gpt-6-luna",
  SCENE_QUOTA: { idFromName: () => "classroom", get: () => ({ fetch: async () => new Response(null, { status: 204 }) }) },
  ...overrides,
});
const MODEL_TEXT = "我先看看袋口，可以请你跟店里问一下吗？";
const modelResponse = (text = MODEL_TEXT, status = "completed") => Response.json({
  status, output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text }] }],
});
const never = () => assert.fail("不应调用外部模型");

test('the audio manifest matches the shipped recording when the asset binding omits its length',async()=>{
  const local=await stat(new URL('../public'+recording.path,import.meta.url));assert.equal(local.size,recording.bytes);
  const env={ASSETS:{fetch:async()=>new Response(new Uint8Array([1,2,3]))}};
  const r=await handleRequest(new Request(host+recording.path,{headers:{Range:'bytes=0-1'}}),env,never);
  assert.equal(r.status,206);assert.equal(r.headers.get('Content-Range'),'bytes 0-1/'+local.size);
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()),new Uint8Array([1,2]));
});

test('audio supports mobile probes, seeks and suffix ranges without calling the model', async () => {
  const bytes=Uint8Array.from({length:36},(_,i)=>i);
  const env={ASSETS:{async fetch(request){
    assert.equal(request.headers.has('Range'),false);
    return new Response(request.method==='HEAD'?null:new ReadableStream({start(c){
      for(let i=0;i<bytes.length;i+=4)c.enqueue(bytes.slice(i,i+4));c.close();
    }}),{headers:{'Content-Type':'audio/mp4','Content-Length':String(bytes.length),'ETag':'"album"'}});
  }}};
  const get=(range,more={},method='GET')=>handleRequest(new Request(host+'/audio/background-lofis.m4a',
    {method,headers:{...(range?{Range:range}:{}),...more}}),env,never);
  for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=7-16',7,16],['bytes=35-',35,35],['bytes=-7',29,35],['bytes=0-300',0,35]]){
    const r=await get(range);assert.equal(r.status,206);assert.equal(r.headers.get('Content-Range'),'bytes '+start+'-'+end+'/36');
    assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes.slice(start,end+1));
  }
  assert.equal((await get('bytes=36-')).status,416);assert.equal((await get('bytes=-0')).status,416);
  assert.equal((await get('bytes=0-1',{'If-Range':'"old"'})).status,200);
  const r=await get();assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes);
  const head=await get(null,{},'HEAD');assert.equal(head.headers.get('Accept-Ranges'),'bytes');assert.equal(head.body,null);
});

test("status only exposes the three public fields and reflects valid configuration", async () => {
  for (const [env, configured] of [[{}, false], [online(), true], [online({ OPENAI_MODEL: "other" }), false]]) {
    const r = await handleRequest(new Request(host + "/api/status"), env, never);
    assert.deepEqual(await r.json(), { provider: "openai", configured, version: "3.0.0-beta.1" });
    assert.equal(r.headers.get("Cache-Control"), "no-store");
  }
});

test("local branch gives a reply that acknowledges the delivery issue", async () => {
  const r = await handleRequest(post(sample), {}, never);
  const body = await r.json();
  assert.equal(r.status, 200); assert.equal(body.mode, "local"); assert.match(body.reply, /袋外/);
});

test("valid fictional messages and bounded history reach Luna Flex with bounded output", async () => {
  let calls = 0;
  const text = "刚才风大，餐洒了，我先问店里。";
  const r = await handleRequest(post({ ...sample, text,history:[{role:"assistant",text:"你到哪了？"}] }), online(), async (url, init) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "gpt-6-luna"); assert.equal(body.service_tier, "flex");
    assert.equal(body.store, false); assert.equal(body.max_output_tokens, 64);
    assert.equal(body.reasoning.effort, "none"); assert.ok(init.signal instanceof AbortSignal);
    assert.equal(body.input.at(-1).content,text); assert.equal(body.input[0].content,"你到哪了？");
    return modelResponse();
  });
  assert.equal(calls, 1); assert.deepEqual(await r.json(), { reply: MODEL_TEXT, mode: "online" });
});

test("platform facts and order notes use no model calls; private details are rejected; other valid dialogue reaches GPT",async()=>{
 for(const text of ['怎么交接？','平台的奖惩是什么？','出处在哪里？']){
  const r=await handleRequest(post({...sample,text,handoff:'quiet'}),online(),never);assert.equal((await r.json()).mode,'fact');
 }
 assert.equal((await handleRequest(post({...sample,text:'手机号是 13912345678'}),online(),never)).status,422);
 assert.equal((await (await handleRequest(post({...sample,text:'楼下风大吗？'}),online(),()=>modelResponse())).json()).mode,'online');
 assert.equal((await (await handleRequest(post(sample),online({SCENE_QUOTA:undefined}),never)).json()).mode,'local');
});

test("model errors, refusals, cutoff and unsafe replies return the local scene exactly once", async () => {
  const attempts = [
    () => Response.json({}, { status: 429 }), () => { throw Error("timeout"); },
    () => modelResponse("未完", "incomplete"), () => modelResponse("加我微信号"),
    () => Response.json({ status: "completed", output: [{ type: "message", role: "assistant", content: [{ type: "refusal" }] }] }),
  ];
  for (const attempt of attempts) {
    let count = 0;
    const data = await (await handleRequest(post(sample), online(), () => { count++; return attempt(); })).json();
    assert.equal(data.mode, "local"); assert.equal(count, 1);
  }
});

test("handles method, size, formats and site boundaries before reserving quota", async () => {
  const cases = [
    [new Request(host + "/api/scene"), 405], [new Request(host + "/api/absent"), 404],
    [post(sample, { Origin: "https://another.example" }), 403], [post(sample, { "Content-Type": "text/plain" }), 415],
    [post({ ...sample, scene: "home" }), 400], [post({ ...sample, theme: "green" }), 400],
    [post({ ...sample, phase:'face' }),409], [post({ ...sample, phase:'remote',handoff:'door' }),409], [post({ ...sample, phase:'shop' }),409],
    [post({ ...sample, text: "餐".repeat(161) }), 400],
    [post({ ...sample, text: "餐".repeat(1800) }), 413], [post(null), 400],
    [new Request(host + "/api/scene", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" }), 400],
  ];
  for (const [req, code] of cases) assert.equal((await handleRequest(req, {}, never)).status, code);
});

test("quota denial and storage outage never start a paid request", async () => {
  for (const func of [() => new Response(null, { status: 429 }), () => { throw Error("outage"); }]) {
    const env = online({ SCENE_QUOTA: { idFromName: () => "id", get: () => ({ fetch: func }) } });
    assert.equal((await (await handleRequest(post(sample), env, never)).json()).mode, "local");
  }
});

test("50 chats per Shanghai day, including free facts; model budget and network limits stay separate",async()=>{
 const store=new Map(),txn={get:async k=>structuredClone(store.get(k)),put:async(k,v)=>store.set(k,structuredClone(v))};
 const quota=new SceneQuota({storage:{transaction:fn=>fn(txn)}});
 let n=0;const check=(client='A',network='net',mark='msg'+(++n),fact=false)=>quota.fetch(new Request('https://internal/reserve',{method:'POST',body:JSON.stringify({client,network,mark,fact})}));
 const original=Date.now;let t=Date.UTC(2026,11,9,15,59);Date.now=()=>t;
 try{
  for(let i=0;i<50;i++)assert.equal((await check('A','net','same',true)).status,204);
  assert.equal(store.get('beta2'),undefined);assert.equal((await (await check()).json()).reason,'visitor');
  t+=60000;assert.equal((await check('A','net','same')).status,204);
  assert.equal((await (await check('A','net','same')).json()).reason,'repeat');
  for(let i=1;i<12;i++)assert.equal((await check('B')).status,204);
  assert.equal((await (await check('C')).json()).reason,'quota');
  for(let i=12;i<50;i++){if(i%12===0)t+=60000;assert.equal((await check('D')).status,204);}
  assert.equal((await (await check('E')).json()).reason,'network');
  t+=86400000;assert.equal((await check()).status,204);
  const row=store.get('beta2');row.monthCount=LIMITS.month-1;assert.equal((await check()).status,204);assert.equal((await (await check()).json()).reason,'quota');
  t=Date.UTC(2027,0,1,12);assert.equal((await check()).status,204);assert.equal(store.get('beta2').monthCount,1);
 }finally{Date.now=original;}
});
test("30 player-visible characters in each direction include punctuation and a composed emoji counts once",async()=>{
 const family="👩‍👧",boundary="餐".repeat(29)+family,allowed="收".repeat(29)+"。";
 const r=await handleRequest(post({...sample,text:boundary,history:[{role:'assistant',text:allowed+'多余'}]}),online(),async(_url,init)=>{
  assert.equal(JSON.parse(init.body).input[0].content,allowed);return modelResponse(allowed);
 });assert.deepEqual(await r.json(),{reply:allowed,mode:'online'});
 assert.equal((await handleRequest(post({...sample,text:boundary+'。'}),online(),never)).status,400);
 const over=await handleRequest(post(sample),online(),()=>modelResponse(allowed+'呀'));const fallback=await over.json();assert.equal(fallback.mode,'local');assert.ok([...fallback.reply].length<=30);
 const blocked=online({SCENE_QUOTA:{idFromName:()=>1,get:()=>({fetch:()=>Response.json({reason:'visitor'},{status:429})})}});
 assert.equal((await handleRequest(post({...sample,text:'怎么交接？'}),blocked,never)).status,429);
});
test("cookie is signed and reused, identifiers and request text stay outside quota storage",async()=>{
 const visit=await handleRequest(new Request(host+'/api/visit'),online(),never);const cookie=visit.headers.get('Set-Cookie').split(';')[0];
 const seen=[];const env=online({SCENE_QUOTA:{idFromName:()=>1,get:()=>({fetch:async(url,opts)=>{seen.push(JSON.parse(opts.body));return new Response(null,{status:204});}})}});
 for(let i=0;i<2;i++)await handleRequest(post(sample,{Cookie:cookie}),env,()=>modelResponse());
 assert.deepEqual(seen[0],seen[1]);assert.ok(Object.values(seen[0]).every(v=>/^[a-f0-9]{32}$/.test(v)));
});
test("static assets pass straight to the binding", async () => {
  const r = await handleRequest(new Request(host + "/"), { ASSETS: { fetch: () => new Response("classroom") } }, never);
  assert.equal(await r.text(), "classroom");
});
