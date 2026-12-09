import {remoteDoor} from './public/contact.js';
import {chatLimits,letters,shortText,chatDay as shanghaiDate} from './public/chat-limits.js';
const VERSION = "2.1.0-beta.2";
const MODEL = "gpt-6-luna";
// Reserve before every upstream attempt, including timeouts. No automatic paid retries.
export const LIMITS = Object.freeze({ browserDay:chatLimits.daily, networkDay:50, minute:12, day:60, month:500, reserveCents:2 });
const UUID=/^[a-f0-9-]{36}$/i;
const THEMES = new Set(["yellow", "orange", "red", "meituan", "taobao", "jd"]);
const SCENE = /^(D(0[1-9]|1[0-9]|2[0-8])|B0[23]|E0[12])$/;
const INSTRUCTIONS =
  "你演课堂叙事游戏里的普通收餐顾客。你将收到一份虚构订单的交接约定及最近几句对话。约定优先，别声称改变了订单、评分或收据。" +
  "用一到两句自然的简体中文回应对方，口吻温和但允许犹豫或不满意。" +
  "只谈本次交餐。别索要姓名、联系方式、地址或付款，别提供奖惩、退款或评分承诺。" +
  "不发链接，不建议危险行为，不作人身评价。回复含标点最多30个字。";
const INTENTS = [
  [/洒|撒了|漏|打翻|破了|损坏|破损/, "餐品有渗漏", "我先从袋外看一下。麻烦你跟店里确认一下能怎样处理。"],
  [/打包|重做|补送|补一份|联系店|联络店/, "联系商家或补送", "好，你先问问店里。我想知道下一份大概什么时候能送到。"],
  [/电梯|楼梯|等梯/, "在楼里等候", "我知道了，电梯有时确实要等。你到了再告诉我。"],
  [/雨|路滑|天气/, "路上天气不好", "我这边也看见下雨了。路上慢一点，到楼下再说。"],
  [/堵|路口|绕|封路|红灯/, "路上耽搁", "原来你绕了路。那我再等一会儿。"],
  [/餐慢|出餐|后厨|等餐|没做好|没做完/, "商家尚未出餐", "是店里还在做啊。你拿到以后再和我说一声吧。"],
  [/晚|超时|迟|耽误|久等|来不及/, "解释迟到", "我刚才有点着急。谢谢你告诉我发生了什么。"],
  [/退款|退单|取消|拒收/, "商量是否收下", "我想先弄清楚餐的情况，再决定要不要收下。"],
  [/提前|早到/, "提前到了", "我还没准备好，等我一下可以吗？"],
  [/放门|门口|前台|楼下|下楼|交接|自提|放哪|哪里拿/, "协商交接地点", "那就按约好的地方交接，我过去接一下。"],
  [/星|好评|评价|打分/, "询问评价", "我想先看看收到的餐，再写自己的感受。"],
  [/意见|建议|满意|感受|反馈/, "询问顾客感受", "我在意的是能不能早一点知道出了什么事。"],
  [/抱歉|对不起|不好意思|辛苦|谢谢|感谢/, "表达歉意或谢意", "我听到了，谢谢你跟我说一声。"],
  [/到了|到啦|送到|您的餐|你的餐|取餐|收餐|用餐|请慢用/, "告知餐已送到", "好，我来接。谢谢你送过来。"],
  [/你好|您好|在吗/, "打招呼", "你好，我在。是有取餐或交接的事吗？"],
];
const DEFAULT_REPLY = "我在听。你是想说送餐情况，还是想和我商量怎么交接？";
const SENSITIVE = /(?:https?:|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d[\d ()+.-]{5,}\d|微信号|身份证|手机号|家庭住址|真实姓名|自杀|自残|伤害自己)/iu;
const UNFIT_REPLY = /(?:[\r\n<>]|加我|付款码|转账|扫码|银行卡|去死|打死|杀了|傻[逼比]|闯红灯|逆行|私聊|身材|性爱|线下见面)/u;

function json(value, status = 200, extra = {}) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra } });
}

function isConfigured(env) {
  return Boolean(env.OPENAI_API_KEY?.trim() && env.OPENAI_MODEL === MODEL && env.SCENE_QUOTA);
}

// Limit the actual streamed bytes too, including requests that omit or misstate Content-Length.
async function readInput(request) {
  const mediaType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") return { status: 415 };
  if (Number(request.headers.get("Content-Length")) > 4096) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  let length = 0;
  const bytes = new Uint8Array(4096);
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.length > bytes.length) {
        await reader.cancel();
        return { status: 413 };
      }
      bytes.set(value, length);
      length += value.length;
    }
    const body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
    if (!body || typeof body.text !== "string" || typeof body.theme !== "string" || typeof body.scene !== "string") return { status: 400 };
    const text = body.text.trim();
    const scene = body.scene.toUpperCase();
    if (!text || letters(text).length > chatLimits.chars || !THEMES.has(body.theme) || !SCENE.test(scene)) return { status: 400 };
    if(body.phase!=='route'&&(body.phase!=='remote'||!remoteDoor(body.handoff)))return {status:409};
    const recent=Array.isArray(body.history)?body.history.slice(-4):[];
    const history=recent.filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string'&&!SENSITIVE.test(x.text)).map(x=>({role:x.role,content:shortText(x.text)}));
    const notes={recycling:'可以询问是否顺手带垃圾，骑手可以婉拒，不保证评分',bell:'请发文字，不要敲门，住户亲自出来',gate:'等在单元门廊',change:'先核对楼号',meeting:'只发消息，前台代收',door:'当面递餐',quiet:'请轻放门口矮凳，不敲门',desk:'前台代收',downstairs:'约在单元门口',ward:'在门诊交接台碰面',lift:'上楼后当面交接'};
    return {text,scene,history,handoff:notes[body.handoff]?body.handoff:'door',note:notes[body.handoff]||'当面协商交接',order:Number.isSafeInteger(body.order)?body.order:0,theme:body.theme};
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}

const encoder=new TextEncoder();
async function signer(secret){
 return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
}
async function digest(key,text){
 const bytes=await crypto.subtle.sign('HMAC',key,encoder.encode(text));
 return Array.from(new Uint8Array(bytes).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
}
async function visitor(request,env){
 const key=await signer(env.OPENAI_API_KEY),value=/(?:^|; *)rider_visit=([a-f0-9-]+)\.([a-f0-9]{32})(?:;|$)/i.exec(request.headers.get('Cookie')||'');
 if(value&&UUID.test(value[1])&&await digest(key,'cookie|'+value[1])===value[2])return {id:value[1],key,headers:{}};
 const id=crypto.randomUUID(),sig=await digest(key,'cookie|'+id);
 return {id,key,headers:{'Set-Cookie':'rider_visit='+id+'.'+sig+'; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000'}};
}
export function factCheck(input){
 if(/站规|扣款|奖惩|五险|补贴|算法|派单规则|申诉|配送费|服务分|骑手评分|平台规则|补几分钟|多少钱一单/.test(input.text))return '站规看手机「站务」，配送费在「账本」里核对。';
 if(/原文|出处|作者|哪一节|引用/.test(input.text))return '手机「GPT」里可以按场景查原文、作者和章节。';
 if(/放哪|放哪里|要不要敲门|怎么交接|能敲门吗/.test(input.text))return input.note+'。';
 return null;
}
export class SceneQuota {
 constructor(state){this.storage=state.storage;}
 async fetch(request){
  const {client,network,mark,fact}=await request.json();
  const now=Date.now(),day=shanghaiDate(now),month=day.slice(0,7),minute=Math.floor(now/60000);
  const reason=await this.storage.transaction(async txn=>{
   const b=await txn.get('beta2')||{};
   if(b.month!==month){b.month=month;b.monthCount=0;}
   if(b.day!==day){b.day=day;b.dayCount=0;b.clients={};b.networks={};}
   if(b.minute!==minute){b.minute=minute;b.minuteCount=0;}
   const previous=b.clients[client]||[];
   // Use a bounded set of daily buckets for free and paid dialogue combined.
   const bucketKey='dialog:'+client.slice(0,3);
   let group=await txn.get(bucketKey);
   if(group?.day!==day)group={day,counts:{}};
   const count=group.counts[client]??previous.length;
   if(count>=LIMITS.browserDay)return 'visitor';
   group.counts[client]=count+1;await txn.put(bucketKey,group);
   if(fact)return '';
   if(previous.includes(mark))return 'repeat';
   if((b.networks[network]||0)>=LIMITS.networkDay)return 'network';
   if(b.monthCount>=LIMITS.month||b.dayCount>=LIMITS.day||b.minuteCount>=LIMITS.minute)return 'quota';
   b.clients[client]=[...previous,mark];b.networks[network]=(b.networks[network]||0)+1;
   b.monthCount++;b.dayCount++;b.minuteCount++;await txn.put('beta2',b);return '';
  });
  return reason?Response.json({reason},{status:429}):new Response(null,{status:204});
 }
}
async function onlineReply(env,input,fetchUpstream){
  const resp = await fetchUpstream("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      service_tier: "flex",
      reasoning: { effort: "none" },
      store: false,
      max_output_tokens: 64,
      instructions: INSTRUCTIONS + " 本单约定：" + input.note,
      input: [...input.history,{role:"user",content:input.text}],
    }),
    signal: AbortSignal.timeout(27000),
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (data.status !== "completed" || !Array.isArray(data.output)) return null;
  const message = data.output.find(item => item?.type === "message" && item.role === "assistant");
  const content = message?.content;
  if (!Array.isArray(content) || content.some(part => part?.type !== "output_text")) return null;
  const reply = content.map(part => typeof part.text === "string" ? part.text : "").join("").trim();
  if(input.handoff==='quiet'&&/请敲|敲两|敲一下|按门铃|敲门叫我/.test(reply))return null;
  if(/罚款|扣[你钱]|给你五星|已经给.*好评|退款成功|报备成功|奖励.*元/.test(reply))return null;
  if (!reply || letters(reply).length > chatLimits.chars || SENSITIVE.test(reply) || UNFIT_REPLY.test(reply) || !/[\u3400-\u9fff]/u.test(reply)) return null;
  return reply;
}

export async function handleRequest(request, env, fetchUpstream = fetch) {
  const url = new URL(request.url);
  if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
  if (url.pathname === "/api/status") {
    if (request.method !== "GET") return json({ error: "仅支持 GET" }, 405, { Allow: "GET" });
    return json({ provider: "openai", configured: isConfigured(env), version: VERSION });
  }
  if(url.pathname==='/api/visit'&&request.method==='GET'){
    if(!isConfigured(env))return json({ready:false});
    const person=await visitor(request,env);return json({ready:true},200,person.headers);
  }
  if (url.pathname !== "/api/scene") return json({ error: "接口不存在" }, 404);
  if (request.method !== "POST") return json({ error: "仅支持 POST" }, 405, { Allow: "POST" });
  const origin = request.headers.get("Origin");
  if ((origin && origin !== url.origin) || request.headers.get("Sec-Fetch-Site") === "cross-site") return json({ error: "只接受本站的请求" }, 403);
  const input = await readInput(request);
  if (input.status) return json({ error: input.status===409?"当面可以直接交谈。路上或顾客不便见面时可以发消息。":"请输入有效的订单消息，每条最多30字。" }, input.status);
  const intents = INTENTS.filter(([pattern]) => pattern.test(input.text)).slice(0, 4);
  const fallback = { reply: intents[0]?.[2] ?? DEFAULT_REPLY, mode: "local" };
  if (SENSITIVE.test(input.text)) return json({error:"请只写虚构的交餐情况，删去私人信息后再发。"},422);
  const fact=factCheck(input);
  if(!isConfigured(env))return json(fact?{reply:fact,mode:'fact'}:{...fallback,reason:'unavailable'});
  const person=await visitor(request,env);
  try{
    const day=shanghaiDate(Date.now());
    const ip=request.headers.get('CF-Connecting-IP')||'development';
    const [client,network,mark]=await Promise.all([
      digest(person.key,'client|'+day+'|'+person.id),digest(person.key,'net|'+day+'|'+ip),
      digest(person.key,'request|'+day+'|'+input.order+'|'+input.handoff+'|'+input.text.replace(/\s/g,''))]);
    const quota=env.SCENE_QUOTA.get(env.SCENE_QUOTA.idFromName('classroom'));
    const permission=await quota.fetch('https://internal/reserve',{method:'POST',body:JSON.stringify({client,network,mark,...(fact?{fact:true}:{})})});
    if(permission.status!==204){
      const data=await permission.json().catch(()=>({}));
      if(data.reason==='visitor')return json({reason:'visitor',error:'今天已聊满50次，明天再来。'},429,person.headers);
      return json({...fallback,reason:data.reason||'quota'},200,person.headers);
    }
    if(fact)return json({reply:fact,mode:'fact'},200,person.headers);
    const reply=await onlineReply(env,input,fetchUpstream);
    if(reply)return json({reply,mode:'online'},200,person.headers);
  }catch{}
  return json(fact?{reply:fact,mode:'fact'}:{...fallback,reason:'unavailable'},200,person.headers);
}

export default { fetch: (request, env) => handleRequest(request, env) };
