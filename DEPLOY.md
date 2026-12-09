# 骑手手记 Beta 1.0 部署说明

Worker 名为 `rider-notes-beta`，工程版本为 `1.0.0-beta.1`。公开地址与发布状态以 [项目首页](README.md) 为准。前端入口和资源放在 `public/`；研究材料无需上传到静态站。

## 在本机运行

使用 Node.js 22.12 或更高版本，按锁定依赖安装并启动本地 Worker。

```sh
npm ci
npm test
npm run dev
```

打开 Wrangler 显示的本地地址。一般情况下可直接在无凭据模式体验顾客台词。如需**强制本地对白**，可运行 `npm run dev -- --var OPENAI_MODEL:local`。用 `GET /api/status` 查看本次配置；`configured` 表示后端所需绑定已经就位，真实服务可用性还取决于账号权限和网络。

## 线上配置

Cloudflare Workers 的静态绑定指向 `./public`。API 请求经 Worker 处理，课堂总额度使用同一份 SQLite 存储的 Durable Object。首个部署包含对应迁移。`compatibility_date` 是 2026-12-01，当前锁定的 Wrangler 4.172.1 配套 workerd 1.20261207.1 已通过本地启动与打包核验。线上验收应再访问正式地址。[兼容日期规则](https://developers.cloudflare.com/workers/configuration/compatibility-dates/) · [静态资源路由](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)

完成 Cloudflare 账号授权后，可按以下命令发布并通过终端的隐藏输入写入模型密钥。只需要离线对白的公开演示可以省略最后一步。若项目已经有同名 Worker，部署应针对预定的账号与项目。凭据不进 `public/`、Git、响应或日志；本地专用文件 `.dev.vars` 和 `.env` 已被忽略。[Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

```sh
npx wrangler whoami
npx wrangler deploy --dry-run
npm run deploy
npx wrangler secret put OPENAI_API_KEY
```

## 接口和成本

| 请求 | 返回 |
| --- | --- |
| `GET /api/status` | `{"provider":"openai","configured":false,"version":"1.0.0-beta.1"}`；根据实际配置返回布尔值。 |
| `POST /api/scene` | 发送 `{"text":"电梯等了好一会儿","scene":"D09","theme":"yellow"}`，返回 `{"reply":"…","mode":"online"}` 或 `{"reply":"…","mode":"local"}`。 |

场景编号支持 D01–D28、B02/B03、E01/E02；主题为 yellow/orange/red，另接受 meituan/taobao/jd。最多 160 个字符、2 KiB JSON。写作输入到达本站 Worker 后，仅最多四个从预设词表选出的虚构意图和场次号交给模型。原话不写入日志、存档或模型请求。顾客各轮分别回应。游戏结果留在浏览器的规则系统里。遇到难以辨认的话，顾客会先请玩家说清楚。

2026 年 12 月 9 日核对的公开 Terra 型号中，`gpt-6.1-terra` 标准短上下文输入每百万 token 1 美元，输出 5 美元；旧款 GPT-5.6 Terra 为 2 美元和 12 美元。这里用较便宜的 6.1 **Flex** 同步请求，输入 0.50 美元、输出 2.50 美元。Batch 同为半价，适合异步任务。Flex 资源或模型权限不可用时，游戏采用本地台词。其他付费模型和标准价档不参与自动重试。[模型页](https://developers.openai.com/api/docs/models/gpt-6.1-terra) · [短上下文价格](https://developers.openai.com/api/docs/pricing?context-length=short) · [Flex 处理](https://developers.openai.com/api/docs/guides/flex-processing)

在线尝试在共享计数器中预占，每分钟至多 40 次、每 UTC 日至多 200 次。超时设为 2.4 秒，每次至多 96 个输出 token。多个请求或重复提交会分别消耗额度；限额适用于整个公开站，无法保证每位参与者都分到一次调用。实际账单以 OpenAI 项目用量为准，已发出的超时请求可能产生费用。本地规则不消耗 OpenAI 额度。服务端 `OPENAI_MODEL` 必须与已核价格的 `gpt-6.1-terra` 一致。

课堂演示可用同一条消息分别检查配置正确、无密钥、额度用尽和断网时的体验。模型输出经服务端完成状态、文本类型、字数和内容检查，再作为纯文本显示。`store: false` 与发送固定意图有助于减少数据处理，供应商的留存安排仍以官方说明及账号设置为准。[Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) · [数据处理](https://developers.openai.com/api/docs/guides/your-data) · [未满十八岁产品指引](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance)
