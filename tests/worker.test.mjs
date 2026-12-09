import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest, SceneQuota } from "../worker.mjs";

const host = "https://classroom.example";
const sample = { scene: "D09", theme: "orange", text: "餐洒了，我先问店里。" };
const post = (body, opts = {}) => new Request(host + "/api/scene", {
  method: "POST", headers: { "Content-Type": "application/json", ...opts }, body: JSON.stringify(body),
});
const online = (overrides = {}) => ({
  OPENAI_API_KEY: "test-value", OPENAI_MODEL: "gpt-6.1-terra",
  SCENE_QUOTA: { idFromName: () => "classroom", get: () => ({ fetch: async () => new Response(null, { status: 204 }) }) },
  ...overrides,
});
const MODEL_TEXT = "我先看看袋口，可以请你跟店里问一下吗？";
const modelResponse = (text = MODEL_TEXT, status = "completed") => Response.json({
  status, output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text }] }],
});
const never = () => assert.fail("不应调用外部模型");

test("status only exposes the three public fields and reflects valid configuration", async () => {
  for (const [env, configured] of [[{}, false], [online(), true], [online({ OPENAI_MODEL: "other" }), false]]) {
    const r = await handleRequest(new Request(host + "/api/status"), env, never);
    assert.deepEqual(await r.json(), { provider: "openai", configured, version: "1.0.0-beta.1" });
    assert.equal(r.headers.get("Cache-Control"), "no-store");
  }
});

test("local branch gives a reply that acknowledges the delivery issue", async () => {
  const r = await handleRequest(post(sample), {}, never);
  const body = await r.json();
  assert.equal(r.status, 200); assert.equal(body.mode, "local"); assert.match(body.reply, /袋外/);
});

test("only fixed classroom cues reach the selected Terra model, with hard token/time limits", async () => {
  let calls = 0;
  const text = "你好我是小明，餐洒了，我先问店里。";
  const r = await handleRequest(post({ ...sample, text }), online(), async (url, init) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "gpt-6.1-terra"); assert.equal(body.service_tier, "flex");
    assert.equal(body.store, false); assert.equal(body.max_output_tokens, 96);
    assert.equal(body.reasoning.effort, "none"); assert.ok(init.signal instanceof AbortSignal);
    assert.match(body.input, /餐品有渗漏/); assert.ok(!JSON.stringify(body).includes("小明"));
    return modelResponse();
  });
  assert.equal(calls, 1); assert.deepEqual(await r.json(), { reply: MODEL_TEXT, mode: "online" });
});

test("invalid configuration, private details and unknown intent stay local", async () => {
  for (const [input, env] of [
    [sample, online({ OPENAI_MODEL: "another-model" })], [sample, online({ SCENE_QUOTA: undefined })],
    [{ ...sample, text: "手机号是 13912345678，餐洒了" }, online()],
    [{ ...sample, text: "蓝蜻蜓和风筝" }, online()],
  ]) assert.equal((await (await handleRequest(post(input), env, never)).json()).mode, "local");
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
    [post({ ...sample, text: "餐".repeat(161) }), 400],
    [post({ ...sample, text: "餐".repeat(800) }), 413], [post(null), 400],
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

test("global quota enforces a minute and UTC day cap; rolls over without individual data", async () => {
  const stored = new Map();
  const txn = { get: async keys => new Map(keys.map(k => [k, stored.get(k)])), put: async vals => Object.entries(vals).forEach(([k,v]) => stored.set(k,v)) };
  const quota = new SceneQuota({ storage: { transaction: fn => fn(txn) } });
  const start = Date.UTC(2026, 11, 9);
  const now = Date.now;
  try {
    for (let minutes = 0; minutes < 5; minutes++) {
      Date.now = () => start + minutes * 60_000;
      for (let i = 0; i < 40; i++) assert.equal((await quota.fetch()).status, 204);
      assert.equal((await quota.fetch()).status, 429);
    }
    Date.now = () => start + 5 * 60_000;
    assert.equal((await quota.fetch()).status, 429);
    Date.now = () => start + 86_400_000;
    assert.equal((await quota.fetch()).status, 204);
    assert.deepEqual([...stored.keys()].sort(), ["day", "minute"]);
  } finally { Date.now = now; }
});

test("static assets pass straight to the binding", async () => {
  const r = await handleRequest(new Request(host + "/"), { ASSETS: { fetch: () => new Response("classroom") } }, never);
  assert.equal(await r.text(), "classroom");
});
