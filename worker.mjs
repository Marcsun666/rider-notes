const VERSION = "1.0.0-beta.1";
const MODEL = "gpt-6.1-terra";
const WINDOWS = [
  { key: "minute", duration: 60_000, limit: 40 },
  { key: "day", duration: 86_400_000, limit: 200 },
];
const THEMES = new Set(["yellow", "orange", "red", "meituan", "taobao", "jd"]);
const SCENE = /^(D(0[1-9]|1[0-9]|2[0-8])|B0[23]|E0[12])$/;
const INSTRUCTIONS =
  "你演课堂叙事游戏里的普通收餐顾客。你收到的只有虚构交接场景的意图词。" +
  "用一到两句自然的简体中文回应对方，口吻温和但允许犹豫或不满意。" +
  "只谈本次交餐。别索要姓名、联系方式、地址或付款，别提供奖惩、退款或评分承诺。" +
  "不发链接，不建议危险行为，不作人身评价。不超过45个汉字。";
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
  if (Number(request.headers.get("Content-Length")) > 2048) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  let length = 0;
  const bytes = new Uint8Array(2048);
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
    if (!text || Array.from(text).length > 160 || !THEMES.has(body.theme) || !SCENE.test(scene)) return { status: 400 };
    return { text, scene };
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}

export class SceneQuota {
  constructor(state) { this.storage = state.storage; }

  async fetch() {
    const now = Date.now();
    const allowed = await this.storage.transaction(async txn => {
      const counters = await txn.get(WINDOWS.map(window => window.key));
      const updates = {};
      for (const { key, duration, limit } of WINDOWS) {
        const period = Math.floor(now / duration);
        const counter = counters.get(key);
        const count = counter?.period === period ? counter.count : 0;
        if (count >= limit) return false;
        updates[key] = { period, count: count + 1 };
      }
      await txn.put(updates);
      return true;
    });
    return new Response(null, { status: allowed ? 204 : 429 });
  }
}

async function onlineReply(env, scene, labels, fetchUpstream) {
  const quota = env.SCENE_QUOTA.get(env.SCENE_QUOTA.idFromName("classroom"));
  const permission = await quota.fetch("https://internal/reserve");
  if (permission.status !== 204) return null;
  const resp = await fetchUpstream("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      service_tier: "flex",
      reasoning: { effort: "none" },
      store: false,
      max_output_tokens: 96,
      instructions: INSTRUCTIONS,
      input: "游戏场次 " + scene + "。交接意图：" + labels.join("、"),
    }),
    signal: AbortSignal.timeout(11000),
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (data.status !== "completed" || !Array.isArray(data.output)) return null;
  const message = data.output.find(item => item?.type === "message" && item.role === "assistant");
  const content = message?.content;
  if (!Array.isArray(content) || content.some(part => part?.type !== "output_text")) return null;
  const reply = content.map(part => typeof part.text === "string" ? part.text : "").join("").trim();
  if (!reply || Array.from(reply).length > 80 || SENSITIVE.test(reply) || UNFIT_REPLY.test(reply) || !/[\u3400-\u9fff]/u.test(reply)) return null;
  return reply;
}

export async function handleRequest(request, env, fetchUpstream = fetch) {
  const url = new URL(request.url);
  if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
  if (url.pathname === "/api/status") {
    if (request.method !== "GET") return json({ error: "仅支持 GET" }, 405, { Allow: "GET" });
    return json({ provider: "openai", configured: isConfigured(env), version: VERSION });
  }
  if (url.pathname !== "/api/scene") return json({ error: "接口不存在" }, 404);
  if (request.method !== "POST") return json({ error: "仅支持 POST" }, 405, { Allow: "POST" });
  const origin = request.headers.get("Origin");
  if ((origin && origin !== url.origin) || request.headers.get("Sec-Fetch-Site") === "cross-site") return json({ error: "只接受本站的请求" }, 403);
  const input = await readInput(request);
  if (input.status) return json({ error: "请使用有效的文字、场次和站点，最多160字" }, input.status);
  const intents = INTENTS.filter(([pattern]) => pattern.test(input.text)).slice(0, 4);
  const fallback = { reply: intents[0]?.[2] ?? DEFAULT_REPLY, mode: "local" };
  if (!isConfigured(env) || !intents.length || SENSITIVE.test(input.text)) return json(fallback);
  try {
    // Only vocabulary authored for the game leaves the Worker. No player text, addresses, account or device IDs.
    const reply = await onlineReply(env, input.scene, intents.map(([, label]) => label), fetchUpstream);
    if (reply) return json({ reply, mode: "online" });
  } catch {
    // Flex interruptions, unavailable quota storage or incomplete output all lead back into the same handoff scene.
  }
  return json(fallback);
}

export default { fetch: (request, env) => handleRequest(request, env) };
