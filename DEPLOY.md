# 骑手手记 Release 3.0 部署

版本为 `3.0.0`，Cloudflare Worker 名为 `rider-notes-beta`。[游戏](https://ridernotes.pages.dev/) · [线上版本状态](https://ridernotes.pages.dev/api/status)

## 3.0 验收

`npm test` 遍历五天的 48 条行程及 18 种结局，核对旧记录打开的新对白、两个并单截止时刻、未交付的收入、存档迁移、回访、站规和模型配额。`node qa/story-routes.mjs` 输出线路用时估算。

预览用 `npm run dev -- --ip 127.0.0.1 --port 8834`。本机安装 Chromium 和 Playwright 后，运行 `node qa/release2-browser.cjs` 检查旧模式，再运行 `node qa/release3-browser.cjs` 在真实浏览器通关五天、重载两处存档、试用旧餐签、删除单独存档并检查手机宽度。可设置 `CHROME_PATH`、`PLAYWRIGHT_MODULE`、`RIDER_TEST_URL` 和实景截图目录 `RIDER_SHOTS`。

## 运行和发布

本地需要 Node.js 22.12 或更高版本，Wrangler 的锁定版本见 package-lock。运行下列命令。测试使用模拟上游。离线开发命令也能试玩所有订单与支线。

```sh
npm ci
npm test
npm run dev -- --var OPENAI_MODEL:local
```

发布顺序为先把通过检查的代码和交接材料送到 GitHub，再从同一份工作树上传 Worker 及 public 资源。研究数据库、分镜、大图预览和本地密钥均留在网站资源目录外。

```sh
npx wrangler deploy --dry-run
npx wrangler deploy --keep-vars --message "骑手手记 Release 3.0"
```

为短网址另部署同一份 public 资源。Pages 项目名为 ridernotes；其 /api 路由通过 GAME 服务绑定转给已上线的主 Worker。两个网址共用模型密钥与全站配额，浏览器存档和访客 Cookie 各按网址保存。发布新版本时依次更新这两处。

```sh
npx wrangler pages deploy --cwd short-site --branch main
```

线上使用已有的 `OPENAI_API_KEY` 加密 Secret、型号变量 `OPENAI_MODEL=gpt-6-luna` 和 `SCENE_QUOTA` Durable Object。如需轮换密钥，用 Wrangler 的隐藏输入。开发用的 .dev.vars 已被 Git 忽略。[Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

这次切换到 Luna 沿用原项目密钥。顾客角色与交接规则仍由 `worker.mjs` 每次随请求发送，字数要求改为 30 字。以后切换型号须同步更新 Worker 的型号校验、Wrangler 的环境变量和测试，再部署后端。[Luna 模型说明](https://developers.openai.com/api/docs/models/gpt-6-luna)

## 顾客消息与用量

| 请求 | 实际行为 |
| --- | --- |
| GET /api/status | 返回 provider、configured、version。configured 表示型号、密钥和限额绑定均已配置。 |
| GET /api/visit | 发送第一条消息前建立同源签名访客凭据。 |
| POST /api/scene | 发出 text、scene、theme、order、handoff、phase 和少量历史。phase 为 route 或 remote。顾客已在场的交接由前端直接完成。 |

玩家发出的气泡即时显示。站规、已有订单备注和出处用固定事实回复。其他合适的内容向 OpenAI Responses API 发起一次 Luna Flex 请求，最多 64 个输出 token，交付文本最多 30 字，服务端超时 27 秒。输入最多 30 字，加至多四条、每条 30 字的历史，请求体上限 4 KiB。服务端检查私人信息、订单约定及返回文本。断网、限额、模型超时、服务异常或输出不合适时接用本地对白。平台不会替玩家购买评分或承诺退款。聊天原文保存在本次打开的页面内存，发给模型的请求带 store:false。额度存储仅保留轮换标识、去重摘要与计数。[Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) · [数据处理](https://developers.openai.com/api/docs/guides/your-data)

| 计数口径 | 上限 |
| --- | --- |
| 一个浏览器 / 上海自然日 | 50 条顾客消息，含事实核对和离线对白。聊满后次日恢复。 |
| 同一网络 / 上海自然日 | 50 次模型请求 |
| 整个站点 | 每分钟 12 次，每日 60 次，每月 500 次 |

每次调用前原子预占额度。超时也算一次，不自动重试。同一访客同一天针对同一订单重复发送相同文字不会再次计费。学校共用网络会共享 50 次模型额度，学生仍可继续玩。访客标识对应浏览器，换设备会产生另一标识。预算估算按每次 0.02 美元预留，500 次合计 10 美元，为用户每月 20 美元的项目预算留下余量。运行时约束是调用次数、固定模型与输入输出上限；其他程序的调用由 OpenAI 项目账单统计。[Luna 型号](https://developers.openai.com/api/docs/models/gpt-6-luna) · [价格](https://developers.openai.com/api/docs/pricing) · [Flex 处理](https://developers.openai.com/api/docs/guides/flex-processing)

## 音乐资源

发布目录中的 `public/audio/background-lofis.m4a` 是整段音轨的网页副本，AAC 立体声约 48 kbps。响度调整已写入音轨。首次点击或按键后才分段请求，浏览器可以边下边播。音频路径经 Worker 返回 HTTP 206，支持 iOS 播放器的开头探测、续播及末尾字节请求。短网址的同名 Pages Function 转发到同一 Worker。[静态资源 Range 说明](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests)替换音轨时一并更新同目录 recording.json 的字节数；测试会和实际文件核对。原录音与解码临时文件留在发布目录外。Cloudflare Pages 和 Workers 的单个静态资源上限均为 25 MiB。[Pages 限制](https://developers.cloudflare.com/pages/platform/limits/) · [Workers 限制](https://developers.cloudflare.com/workers/platform/limits/)

## 验收

公开域名的首页应显示「骑手手记」，状态接口应显示 3.0.0。桌面键盘和手机触屏各做一次从派单、取餐到交付、钱包、收工的流程。用「怎么交接？」验证无模型收费的备注核对。检查当面交付时手机只读、门外放餐能发消息、订单结束后只能查看。旧演示链接应打开模式选择。检查任务三档、暂停退出、微笑行动成功及超时扣款。取材页为 /sources.html。

过桥验收覆盖三座桥的南北两个方向。开着地图、接单窗口和红灯提示分别停车观察，车流应继续移动。待绿灯后再起步，已在后台的标签页不补算离开期间的路程。

还应观察 22:00 交班、过夜开工、旧夜班的订单期限，以及手机与桌面的配乐开关。抽查城外四边和东西两个河口，山林应在道路外，云雨与街景共用光照。
