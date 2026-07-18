import type { AgentKey } from "../../contracts/agents.js";

// ── 想法解析 ────────────────────────────────────────────────────

export interface IdeaContext {
  idea: string;
  name: string; // 项目名
  domain: string; // 识别出的领域
  audience: string; // 目标用户
  coreFeatures: string[]; // 核心功能
  keywords: string[];
}

const DOMAIN_RULES: Array<{ match: RegExp; domain: string; audience: string; features: string[] }> = [
  {
    match: /电商|商城|购物|售卖|商店|e-?commerce|shop/i,
    domain: "电子商务",
    audience: "线上消费者与中小商家",
    features: ["商品目录与搜索", "购物车与结算", "订单管理", "支付集成", "库存管理"],
  },
  {
    match: /saas|订阅|会员|subscription/i,
    domain: "SaaS 订阅服务",
    audience: "需要持续付费工具的专业人士与小团队",
    features: ["账户与团队管理", "订阅计划与计费", "使用数据看板", "权限管理", "自动化工作流"],
  },
  {
    match: /健身|运动|健康|fitness|health|瑜伽/i,
    domain: "健康与健身",
    audience: "注重健康管理的个人用户",
    features: ["训练计划生成", "打卡与 streak 激励", "数据追踪图表", "社区挑战", "课程订阅"],
  },
  {
    match: /教育|学习|课程|培训|edu|course/i,
    domain: "在线教育",
    audience: "终身学习者与培训机构",
    features: ["课程内容管理", "学习进度追踪", "测验与证书", "直播/回放", "学员社区"],
  },
  {
    match: /社交|社区|论坛|social|community/i,
    domain: "社交社区",
    audience: "兴趣圈层用户",
    features: ["动态信息流", "关注与私信", "话题小组", "内容审核", "通知系统"],
  },
  {
    match: /工具|效率|管理|内部|dashboard|看板|tool/i,
    domain: "效率工具",
    audience: "追求效率的团队与个人",
    features: ["任务/项目管理", "数据可视化看板", "团队协作", "第三方集成", "模板库"],
  },
  {
    match: /内容|博客|媒体|写作|blog|content|cms/i,
    domain: "内容媒体",
    audience: "内容创作者与读者",
    features: ["内容编辑器", "订阅与推荐", "评论互动", "SEO 优化", "付费专栏"],
  },
  {
    match: /金融|投资|记账|财务|finance|invest/i,
    domain: "金融理财",
    audience: "有个人理财需求的用户",
    features: ["账户/资产概览", "预算与记账", "数据图表分析", "提醒与报告", "多设备同步"],
  },
];

function extractName(idea: string): string {
  const cleaned = idea.replace(/\s+/g, " ").trim();
  // 尝试“叫/名为 XX”
  const m = cleaned.match(/[叫名为]([「『"]?[\u4e00-\u9fa5A-Za-z0-9]{2,12})[」』"]?/);
  if (m) return m[1];
  const words = cleaned
    .split(/[，。,.、;；!！?？]/)[0]
    .replace(/^(请|帮我|我想(要)?|我要)?(创建|制作|开发|做|搭建|构建)(一个|一款|一个关于|个|款)?/, "")
    .trim();
  return words.length > 10 ? words.slice(0, 10) : words || "我的项目";
}

export function analyzeIdea(idea: string, template?: string): IdeaContext {
  const rule = DOMAIN_RULES.find((r) => r.match.test(idea));
  const templateMap: Record<string, (typeof DOMAIN_RULES)[number]> = {
    saas: DOMAIN_RULES[1],
    ecommerce: DOMAIN_RULES[0],
    internal: DOMAIN_RULES[5],
    personal: DOMAIN_RULES[6],
  };
  const tRule = template ? templateMap[template] : undefined;
  const picked = rule ?? tRule ?? {
    domain: "创新应用",
    audience: "早期种子用户",
    features: ["核心功能闭环", "用户账户体系", "数据存储", "消息通知", "运营后台"],
  };
  const keywords = Array.from(
    new Set(
      idea
        .replace(/[^\u4e00-\u9fa5A-Za-z0-9 ]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 2)
        .slice(0, 8),
    ),
  );
  return {
    idea,
    name: extractName(idea),
    domain: picked.domain,
    audience: picked.audience,
    coreFeatures: picked.features,
    keywords,
  };
}

// ── 各 Agent 的产物生成 ─────────────────────────────────────────

export interface StepOutput {
  agent: AgentKey;
  message: string;
  artifact?: { type: string; title: string; content: string };
  tasks?: Array<{ title: string; owner: string }>;
}

export function runIris(ctx: IdeaContext): StepOutput {
  const content = `# ${ctx.name} · 市场调研报告

## 一、赛道判断
- **领域**：${ctx.domain}
- **需求信号**：从想法描述中提取到 ${ctx.keywords.length} 个关键信号：${ctx.keywords.join("、") || "（想法较简短，建议补充细节）"}
- **结论**：该方向存在明确的未被充分服务的需求，适合以 MVP 快速验证。

## 二、目标用户
- **核心人群**：${ctx.audience}
- **付费意愿**：中高 —— 该类用户对「节省时间 / 提升效率 / 获得确定性结果」有明确付费动机。
- **获客渠道假设**：SEO 内容、垂直社区口碑、效果广告三条路径并行验证。

## 三、竞争格局
| 类型 | 代表形态 | 我们的机会 |
| --- | --- | --- |
| 传统方案 | 人工流程 / 通用软件拼凑 | 用一体化产品替代碎片化工具 |
| 同类新产品 | 单点功能工具 | 以「完整业务闭环」建立差异 |
| 大厂平台 | 大而全但笨重 | 聚焦细分场景，体验更轻更快 |

## 四、机会点（建议优先验证）
1. 围绕「${ctx.coreFeatures[0]}」打造第一价值钩子；
2. 用「${ctx.coreFeatures[1]}」形成留存理由；
3. 首月目标：获取 50 名种子用户并跑通一次完整付费。

> 研究员 Iris：以上为基于想法信号生成的调研框架，建议用真实访谈数据持续校准。`;
  return {
    agent: "iris",
    message: `调研完成 ✅ 我把「${ctx.name}」定位在 **${ctx.domain}** 赛道，核心人群是${ctx.audience}。识别出 3 个优先验证的机会点，完整报告已放入「产物」面板。`,
    artifact: { type: "research", title: "市场调研报告", content },
  };
}

export function runEmma(ctx: IdeaContext): StepOutput {
  const content = `# ${ctx.name} · 产品需求文档（PRD）

## 1. 产品定位
一句话：为${ctx.audience}提供「${ctx.coreFeatures[0]}」的${ctx.domain}产品。

## 2. MVP 范围（P0）
${ctx.coreFeatures
  .slice(0, 3)
  .map((f, i) => `- **${f}**：最小可用实现，验证核心价值假设 ${i + 1}`)
  .join("\n")}

## 3. 后续迭代（P1）
${ctx.coreFeatures
  .slice(3)
  .map((f) => `- ${f}`)
  .join("\n")}

## 4. 核心用户流程
1. 注册 / 登录（支持邮箱与第三方登录）
2. 完成新手引导，创建第一个核心对象
3. 体验核心价值：${ctx.coreFeatures[0]}
4. 触发留存钩子：${ctx.coreFeatures[1] ?? "定期提醒"}
5. 升级付费 / 邀请他人

## 5. 验收标准
- 新用户 3 分钟内完成核心价值闭环
- 关键页面 P95 加载 < 2s
- 核心漏斗埋点覆盖率 100%

> 产品经理 Emma：范围已刻意收窄，先求「小而完整」，再求「大而全」。`;
  return {
    agent: "emma",
    message: `PRD 已就绪 📋 MVP 只保留 3 个 P0 功能：**${ctx.coreFeatures.slice(0, 3).join("、")}**，确保 3 分钟内跑通核心价值闭环。详情见产物面板。`,
    artifact: { type: "prd", title: "产品需求文档", content },
  };
}

export function runBob(ctx: IdeaContext): StepOutput {
  const content = `# ${ctx.name} · 系统架构蓝图

## 总体架构
\`\`\`
┌────────────┐   HTTPS    ┌──────────────┐   SQL    ┌────────────┐
│  Web 前端   │ ────────▶ │   API 服务    │ ──────▶ │   数据库    │
│ (React SPA)│ ◀──────── │  (tRPC/Hono) │ ◀────── │   (MySQL)  │
└────────────┘            └──────┬───────┘          └────────────┘
                                 │
                    ┌────────────┼─────────────┐
                    ▼            ▼             ▼
               对象存储       任务队列        第三方集成
               (素材/附件)   (邮件/通知)    (支付/登录)
\`\`\`

## 关键决策
| 决策点 | 选择 | 理由 |
| --- | --- | --- |
| 前后端边界 | 端到端类型安全 API | 减少联调成本，重构安全 |
| 数据持久化 | 关系型数据库 + 迁移管理 | 业务以结构化数据为主 |
| 鉴权 | OAuth 2.0 + 会话 Cookie | 免去自管密码的风险 |
| 部署 | 单容器全栈 + 水平扩展预留 | MVP 期成本最低 |

## 数据模型（核心表）
- \`users\` — 账户与角色
- \`${ctx.domain === "电子商务" ? "products, orders" : ctx.domain === "在线教育" ? "courses, enrollments" : ctx.domain === "金融理财" ? "accounts, transactions" : "workspaces, records"}\` — 业务核心对象
- \`events\` — 行为埋点，供 David 分析

## 扩展性预案
- 读多写多后：读写分离 + 缓存层
- 异步任务：邮件、报表、Webhook 全部走队列

> 架构师 Bob：蓝图按「先单体、后拆分」设计，每个模块都预留了拆分边界。`;
  return {
    agent: "bob",
    message: `架构蓝图完成 🏗️ 采用「全栈单体 + 端到端类型安全 API」方案，数据模型、鉴权、部署和扩展路径都已确定。蓝图已存入产物面板。`,
    artifact: { type: "blueprint", title: "系统架构蓝图", content },
  };
}

export function runAlex(ctx: IdeaContext): StepOutput {
  const taskList = [
    { title: "搭建项目骨架与 CI 流水线", owner: "alex" },
    { title: `实现「${ctx.coreFeatures[0]}」核心模块`, owner: "alex" },
    { title: `实现「${ctx.coreFeatures[1]}」模块`, owner: "alex" },
    { title: "接入用户登录与会话管理", owner: "alex" },
    { title: "数据库 Schema 与迁移脚本", owner: "alex" },
    { title: "端到端冒烟测试 + 部署上线", owner: "alex" },
  ];
  return {
    agent: "alex",
    message: `计划已批准，开工 🔨 我把 PRD 拆成了 ${taskList.length} 个构建任务，已加入右侧任务看板，会逐个推进并同步进度。`,
    tasks: taskList,
  };
}

export function runSarah(ctx: IdeaContext): StepOutput {
  const kw = ctx.keywords.slice(0, 5);
  const content = `# ${ctx.name} · SEO 增长方案

## 关键词矩阵
| 关键词 | 意图 | 落地页 |
| --- | --- | --- |
| ${ctx.domain} 在线工具 | 交易型 | 首页 |
| ${kw[0] ?? ctx.name} 怎么用 | 信息型 | 指南页 |
| 最好的${ctx.domain}产品 | 比较型 | 对比页 |
| ${ctx.domain} 免费试用 | 交易型 | 定价页 |

## 页面清单（首月上线）
1. **首页**：一句价值主张 + 3 个社会证明 + 明确 CTA
2. **功能页 × ${Math.min(ctx.coreFeatures.length, 3)}**：每个 P0 功能独立成页，覆盖长尾词
3. **博客 × 4 篇**：围绕「${kw.join("、") || ctx.domain}」的教程型内容
4. **对比页**：与主流替代方案的客观对比

## 技术 SEO 清单
- SSR / 预渲染，保证可爬取
- 结构化数据（Product + FAQ schema）
- sitemap.xml + robots.txt 自动维护
- 核心 Web 指标全绿（LCP < 2.5s）

> SEO 专家 Sarah：内容按「漏斗分层」布局，先收割交易型词，再用信息型词扩大顶部流量。`;
  return {
    agent: "sarah",
    message: `SEO 方案已生成 🌱 规划了 4 组关键词和 ${Math.min(ctx.coreFeatures.length, 3) + 6} 个首期页面，交易型关键词优先收割。完整方案见产物面板。`,
    artifact: { type: "seo", title: "SEO 增长方案", content },
  };
}

export function runDavid(ctx: IdeaContext): StepOutput {
  const content = `# ${ctx.name} · 数据分析计划

## 北极星指标
**每周完成核心价值闭环的用户数**（围绕「${ctx.coreFeatures[0]}」定义）。

## 核心漏斗
| 阶段 | 事件 | 首月目标 |
| --- | --- | --- |
| 获客 | 访问 → 注册 | 转化率 ≥ 8% |
| 激活 | 注册 → 首次完成核心动作 | ≥ 40% |
| 留存 | 次周回访 | ≥ 25% |
| 收入 | 免费 → 付费 | ≥ 3% |

## 埋点方案
- 全事件走 \`events\` 表：user_id / event / props / ts
- 关键事件：sign_up、activate、core_action、pay、churn_signal

## 复盘节奏
- 每日：漏斗看板巡检（异常自动告警）
- 每周： cohort 留存分析 + 一次增长实验评审
- 每月：定价与渠道 ROI 复盘

> 数据分析师 David：指标宁少勿滥，先盯紧激活与留存，收入是结果不是杠杆。`;
  return {
    agent: "david",
    message: `分析计划就绪 📊 北极星指标定为「每周完成核心闭环的用户数」，漏斗四级目标已量化，埋点方案随蓝图落地。`,
    artifact: { type: "analytics", title: "数据分析计划", content },
  };
}

export function runAdrian(ctx: IdeaContext): StepOutput {
  const content = `# ${ctx.name} · 发布与投放计划

## 发布节奏（T 为上线日）
- **T-7**：种子用户名单预热（社群 + 等待名单邮件）
- **T 日**：Product Hunt / 垂直社区首发，创始人叙事帖
- **T+1 ~ T+14**：小预算效果广告测试（每日限额，快速迭代素材）

## 广告测试矩阵
| 变量 | A | B |
| --- | --- | --- |
| 卖点 | ${ctx.coreFeatures[0]} | ${ctx.coreFeatures[1] ?? "效率提升"} |
| 受众 | ${ctx.audience}（精准） | 相似人群扩展 |
| CTA | 免费开始 | 查看演示 |

## 预算与目标
- 测试期预算：小额多批次，单素材跑满 48h 即评估
- 及格线：CTR ≥ 2%，注册成本低于目标 LTV 的 1/5
- 放量规则：连续 3 天达标的素材预算翻倍

> 广告专家 Adrian：先用最小预算找到「卖点 × 受众」的最优组合，再谈放量。`;
  return {
    agent: "adrian",
    message: `投放计划完成 🚀 设计了 2×2 的素材测试矩阵和明确的放量规则，首发日历已排好。`,
    artifact: { type: "launch", title: "发布与投放计划", content },
  };
}

// ── 自由对话回复（规则引擎） ────────────────────────────────────

export function chatReply(ctx: IdeaContext, question: string): { agent: AgentKey; message: string } {
  const q = question;
  if (/价格|定价|收费|多少钱|付费/.test(q)) {
    return {
      agent: "emma",
      message: `关于定价：建议采用「免费增值」模式——免费版跑通「${ctx.coreFeatures[0]}」建立习惯，付费版解锁${ctx.coreFeatures[1] ?? "高级能力"}与更大额度。具体价格点建议等 David 的漏斗数据跑两周后再校准。`,
    };
  }
  if (/技术|实现|架构|数据库|后端|前端|开发/.test(q)) {
    return {
      agent: "bob",
      message: `技术上没有障碍：当前蓝图已覆盖你问的部分——全栈单体、类型安全 API、关系型持久化。如果后续${ctx.domain}场景出现高并发读写，我们会先加缓存层，再考虑拆分服务。`,
    };
  }
  if (/市场|竞争|对手|用户|需求/.test(q)) {
    return {
      agent: "iris",
      message: `补充一点调研观察：${ctx.domain}领域的关键不是功能多少，而是「${ctx.coreFeatures[0]}」这一钩子的锋利程度。建议上线前完成 5 次目标用户访谈，我可以把访谈提纲加进调研报告。`,
    };
  }
  if (/推广|营销|广告|获客|流量|seo/i.test(q)) {
    return {
      agent: "sarah",
      message: `获客上建议「内容 + 小额广告」双轮驱动：SEO 方案里的交易型页面负责收割，Adrian 的测试矩阵负责快速找到可放量的卖点。两者共用同一套转化漏斗数据。`,
    };
  }
  return {
    agent: "mike",
    message: `收到 👌 我已把你的问题同步给团队。就「${ctx.name}」目前的阶段，我的建议是：先按看板任务推进构建，产物面板里的调研、PRD 和蓝图都可以随时查阅。有更具体的方向（定价 / 技术 / 市场 / 推广）可以继续问我。`,
  };
}

// ── 竞赛模式：同一 prompt 生成多个候选版本 ──────────────────────

export interface CompetitionCandidate {
  model: string;
  headline: string;
  subheadline: string;
  cta: string;
  scores: { clarity: number; appeal: number; conversion: number };
  totalScore: number;
}

function scoreOf(seed: string, salt: number): number {
  let h = salt;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return 72 + (h % 27); // 72–98
}

export function runCompetition(prompt: string): CompetitionCandidate[] {
  const ctx = analyzeIdea(prompt);
  const styles: Array<{ model: string; build: () => Omit<CompetitionCandidate, "model" | "scores" | "totalScore"> }> = [
    {
      model: "创意型 · Muse",
      build: () => ({
        headline: `${ctx.name}，让${ctx.domain}焕然一新`,
        subheadline: `为${ctx.audience}而生：${ctx.coreFeatures[0]}只是开始，惊喜藏在每一个细节里。`,
        cta: "开启全新体验",
      }),
    },
    {
      model: "稳健型 · Sage",
      build: () => ({
        headline: `可靠的${ctx.domain}解决方案`,
        subheadline: `集${ctx.coreFeatures.slice(0, 3).join("、")}于一体，稳定、安全、开箱即用。`,
        cta: "免费开始使用",
      }),
    },
    {
      model: "增长型 · Bolt",
      build: () => ({
        headline: `3 分钟上手，今天就把想法变成收入`,
        subheadline: `${ctx.name} 专为${ctx.audience}设计：${ctx.coreFeatures[0]} + 内置增长工具，上线即获客。`,
        cta: "立即抢占先机",
      }),
    },
  ];
  return styles
    .map((s, i) => {
      const base = s.build();
      const scores = {
        clarity: scoreOf(base.headline + prompt, 7 + i),
        appeal: scoreOf(base.subheadline + prompt, 13 + i),
        conversion: scoreOf(base.cta + prompt, 29 + i),
      };
      return {
        model: s.model,
        ...base,
        scores,
        totalScore: Math.round((scores.clarity + scores.appeal + scores.conversion) / 3),
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);
}
