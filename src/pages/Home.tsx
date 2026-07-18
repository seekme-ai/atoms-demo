import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, ArrowUp, Plus, X } from "lucide-react";
import { SiteNavbar } from "@/components/SiteNavbar";
import { AgentAvatar } from "@/components/AgentAvatar";
import { AGENT_LIST } from "@contracts/agents";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";

const PENDING_KEY = "atoms.pendingIdea";

const TEMPLATES = [
  { key: "saas", label: "SaaS 应用", idea: "创建一个具有用户登录和数据库存储功能的 SaaS 订阅应用，帮助小团队管理客户跟进" },
  { key: "ecommerce", label: "电子商务", idea: "创建一个手工艺品在线商城，支持商品浏览、购物车和安全结算" },
  { key: "internal", label: "内部工具", idea: "创建一个公司内部的项目进度看板工具，支持任务分配和数据统计" },
  { key: "personal", label: "个人项目", idea: "创建一个个人健身打卡应用，可以记录训练计划并追踪坚持天数" },
];

export default function Home() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [idea, setIdea] = useState("");
  const [template, setTemplate] = useState<string | undefined>();
  const [noticeOpen, setNoticeOpen] = useState(true);

  const createMut = trpc.project.create.useMutation({
    onSuccess: ({ projectId }) => {
      sessionStorage.removeItem(PENDING_KEY);
      navigate(`/project/${projectId}`);
    },
  });

  // 登录回来后自动继续创建
  useEffect(() => {
    if (!user) return;
    const pending = sessionStorage.getItem(PENDING_KEY);
    if (pending) {
      try {
        const { idea: i, template: t } = JSON.parse(pending);
        if (i && !createMut.isPending && !createMut.isSuccess) {
          createMut.mutate({ idea: i, template: t });
        }
      } catch {
        sessionStorage.removeItem(PENDING_KEY);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const start = (rawIdea?: string, tpl?: string) => {
    const finalIdea = (rawIdea ?? idea).trim();
    if (finalIdea.length < 4 || createMut.isPending) return;
    if (!isAuthenticated) {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ idea: finalIdea, template: tpl ?? template }));
      navigate("/login");
      return;
    }
    createMut.mutate({ idea: finalIdea, template: tpl ?? template });
  };

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-neutral-900 antialiased">
      <SiteNavbar />

      {/* ── Hero ─────────────────────────────────── */}
      <section className="pt-28 pb-16 px-5">
        <div className="mx-auto max-w-3xl text-center">
          {noticeOpen && (
            <div className="inline-flex items-center gap-2 text-xs text-neutral-500 bg-neutral-100 rounded-full pl-3 pr-1.5 py-1.5 mb-8">
              <span className="font-medium text-neutral-600">Notice</span>
              <span>·</span>
              <span>GPT-5.6 Sol is now available</span>
              <button
                onClick={() => setNoticeOpen(false)}
                className="w-5 h-5 rounded-full hover:bg-neutral-200 flex items-center justify-center"
                aria-label="关闭"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="flex justify-center -space-x-2 mb-6">
            {AGENT_LIST.slice(0, 8).map((a) => (
              <AgentAvatar key={a.key} agentKey={a.key} size={44} className="ring-2 ring-[#FBFBF9]" />
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            把想法变成可销售的 <span className="whitespace-nowrap">产品</span>
          </h1>
          <p className="mt-4 text-neutral-500 text-lg">
            AI 员工用于验证想法、构建产品并获取客户。几分钟内完成。无需编码。
          </p>

          {/* 想法输入框 */}
          <div id="hero-input" className="mt-8 mx-auto max-w-xl rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm focus-within:shadow-md focus-within:border-neutral-300 transition text-left">
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  start();
                }
              }}
              rows={2}
              placeholder="创建一个具有用户登录和数据库存储功能的SaaS订阅应用…"
              className="w-full resize-none outline-none text-[15px] placeholder:text-neutral-400 bg-transparent"
            />
            <div className="flex items-center justify-between mt-2">
              <button
                className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400 hover:bg-neutral-50"
                aria-label="添加附件"
                title="添加附件（即将推出）"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => start()}
                disabled={idea.trim().length < 4 || createMut.isPending}
                className="px-5 py-2 rounded-full bg-[#2E53F6] text-white text-sm font-medium hover:bg-[#1f3fd1] transition disabled:opacity-40 flex items-center gap-1.5"
              >
                {createMut.isPending ? "创建中…" : "开始"} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 模板 */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className="text-neutral-400">从模板开始</span>
            {TEMPLATES.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setIdea(t.idea);
                  setTemplate(t.key);
                }}
                className={`px-3.5 py-1.5 rounded-full border transition ${
                  template === t.key
                    ? "border-[#2E53F6] text-[#2E53F6] bg-blue-50"
                    : "border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* 示例项目 */}
          <div className="mt-10 flex flex-wrap justify-center gap-3 text-xs text-neutral-500">
            {["Investment Portfolio Monitor", "AI-Powered Manga App", "Fitness App"].map((s) => (
              <span key={s} className="px-3 py-1.5 rounded-full bg-neutral-100">{s}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── 信任墙 ───────────────────────────────── */}
      <section className="py-10 border-y border-neutral-200/70 bg-white overflow-hidden">
        <p className="text-center text-sm text-neutral-400 mb-6">受到来自以下地区客户的信赖</p>
        <div className="relative">
          <div className="flex gap-14 w-max animate-[marquee_28s_linear_infinite] px-7">
            {["GitHub", "Product Hunt", "Vercel", "Stripe", "Notion", "Figma", "Linear", "Supabase", "Shopify", "Twilio",
              "GitHub", "Product Hunt", "Vercel", "Stripe", "Notion", "Figma", "Linear", "Supabase", "Shopify", "Twilio"].map((b, i) => (
              <span key={i} className="text-xl font-bold text-neutral-300 whitespace-nowrap tracking-tight">{b}</span>
            ))}
          </div>
        </div>
        <style>{`@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
        <div className="mx-auto max-w-4xl mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 px-5 text-center">
          {[
            ["165K", "个 GitHub 星标"],
            ["每周第 1 名", "Product Hunt 产品"],
            ["~30 篇", "ICLR/NeurIPS/ACL 等学术论文"],
          ].map(([a, b]) => (
            <div key={b}>
              <div className="text-2xl font-extrabold">{a}</div>
              <div className="text-sm text-neutral-500 mt-1">{b}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── AI 团队 ──────────────────────────────── */}
      <section className="py-20 px-5">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center">
            你的 AI Team，帮助你更快构建并赢得客户
          </h2>
          <p className="mt-4 text-center text-neutral-500 max-w-2xl mx-auto">
            一个完整的 AI 团队，帮助你以更低成本更快发布。你做决策，智能体负责研究、规划、构建、测试和增长。
          </p>
          <div className="mt-10 flex gap-4 overflow-x-auto pb-4 snap-x [-ms-overflow-style:none] [scrollbar-width:thin]">
            {AGENT_LIST.map((a) => (
              <div
                key={a.key}
                className="snap-start shrink-0 w-64 rounded-3xl bg-white border border-neutral-200 p-6 hover:shadow-md transition"
              >
                <AgentAvatar agentKey={a.key} size={56} />
                <div className="mt-4 font-bold text-lg">{a.name}</div>
                <div className="text-xs font-medium text-[#2E53F6] mt-0.5">{a.roleEn}</div>
                <p className="mt-3 text-sm text-neutral-500 leading-relaxed">{a.intro}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 功能互动区 ───────────────────────────── */}
      <FeatureShowcase onTry={() => document.getElementById("hero-input")?.scrollIntoView({ behavior: "smooth" })} />

      {/* ── 工具包 ───────────────────────────────── */}
      <section id="toolkit" className="py-20 px-5 bg-white border-y border-neutral-200/70">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            你所需的一切
            <br />
            构建、发布与变现
            <span className="text-neutral-300">，收入集中展示</span>
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: "🎨", title: "可视化编辑器", desc: "精准实现你的设计。一个可视化编辑器，可快速调整布局和组件。", to: "/dashboard" },
              { icon: "☁️", title: "Atoms 云", desc: "为你的应用提供全栈后端，包括用户登录、数据库、集成和可扩展的托管。", to: "/dashboard" },
              { icon: "⚔️", title: "竞赛模式", desc: "在多个模型上运行你的 prompt，即刻获得最佳版本。", to: "/compete" },
              { icon: "⚡", title: "即时 AI 集成", desc: "为你的产品添加强大的 AI 能力 — 无需 API 密钥，无需设置。", to: "/dashboard" },
              { icon: "🌱", title: "SEO 智能体", desc: "自动使你的网站搜索引擎可见，让 Google 能爬取、索引并排名页面。", to: "/dashboard" },
              { icon: "📣", title: "广告专家", desc: "以更少的人工工作实现增长扩展，管理广告系列创建、跟踪和优化。", to: "/dashboard" },
            ].map((c) => (
              <ToolkitCard key={c.title} {...c} />
            ))}
          </div>
        </div>
      </section>

      {/* ── 成功故事 ─────────────────────────────── */}
      <SuccessStories />

      {/* ── 定价 CTA ─────────────────────────────── */}
      <section id="pricing" className="py-20 px-5 bg-white border-t border-neutral-200/70">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center">
            免费开始。灵活扩展。
          </h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { name: "免费版", price: "¥0", feats: ["1 个进行中的项目", "完整 AI 团队协作", "基础产物导出"], cta: "免费开始" },
              { name: "专业版", price: "¥99/月", feats: ["不限项目数量", "竞赛模式无限次", "优先构建队列", "自定义域名"], cta: "立即升级", hot: true },
              { name: "团队版", price: "¥399/月", feats: ["5 个协作席位", "团队共享工作区", "专属客户经理", "SLA 保障"], cta: "联系销售" },
            ].map((p) => (
              <div
                key={p.name}
                className={`rounded-3xl border p-7 flex flex-col ${
                  p.hot ? "border-[#2E53F6] shadow-lg shadow-blue-100" : "border-neutral-200"
                }`}
              >
                {p.hot && <span className="text-xs font-bold text-[#2E53F6] mb-2">最受欢迎</span>}
                <div className="font-bold text-lg">{p.name}</div>
                <div className="mt-2 text-3xl font-extrabold">{p.price}</div>
                <ul className="mt-5 space-y-2 text-sm text-neutral-600 flex-1">
                  {p.feats.map((f) => (
                    <li key={f} className="flex gap-2"><span className="text-[#2E53F6]">✓</span>{f}</li>
                  ))}
                </ul>
                <PricingButton label={p.cta} hot={!!p.hot} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 底部 CTA + Footer ────────────────────── */}
      <footer className="bg-neutral-950 text-white">
        <div className="mx-auto max-w-5xl px-5 py-24 text-center">
          <div className="flex justify-center -space-x-2 mb-8">
            {AGENT_LIST.slice(0, 8).map((a) => (
              <AgentAvatar key={a.key} agentKey={a.key} size={40} className="ring-2 ring-neutral-950" />
            ))}
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">把想法变成可销售的产品</h2>
          <StartButton />
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-neutral-400">
            <span className="flex items-center gap-2 text-white font-bold">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="12" r="2.6" fill="#2E53F6" />
                <ellipse cx="12" cy="12" rx="10" ry="4.2" stroke="#fff" strokeWidth="1.6" transform="rotate(30 12 12)" />
                <ellipse cx="12" cy="12" rx="10" ry="4.2" stroke="#fff" strokeWidth="1.6" transform="rotate(-30 12 12)" />
              </svg>
              Atoms
            </span>
            <div className="flex gap-6">
              <a className="hover:text-white transition cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>产品</a>
              <a className="hover:text-white transition cursor-pointer" href="#pricing">定价</a>
              <a className="hover:text-white transition cursor-pointer" href="#toolkit">资源</a>
            </div>
            <span>© 2026 Atoms. 用 AI 构建网站与应用，无需编码。</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── 子组件 ─────────────────────────────────────── */

function PricingButton({ label, hot }: { label: string; hot: boolean }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  return (
    <button
      onClick={() => navigate(isAuthenticated ? "/dashboard" : "/login")}
      className={`mt-6 w-full py-2.5 rounded-full text-sm font-medium transition ${
        hot ? "bg-[#2E53F6] text-white hover:bg-[#1f3fd1]" : "bg-neutral-100 hover:bg-neutral-200"
      }`}
    >
      {label}
    </button>
  );
}

function StartButton() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  return (
    <button
      onClick={() => navigate(isAuthenticated ? "/dashboard" : "/login")}
      className="mt-10 px-8 py-3.5 rounded-full bg-[#2E53F6] text-white font-semibold hover:bg-[#1f3fd1] transition inline-flex items-center gap-2"
    >
      开始 <ArrowRight className="w-4 h-4" />
    </button>
  );
}

const FEATURES = [
  {
    title: "几分钟即可上线，不用等几周",
    desc: "告诉 Atoms 你的想法，几分钟内就能看到它构建出可用的应用。通过与 AI 聊天，获取完整的功能页面、流程和特性。",
    mock: { user: "创建一个 AI 天气网站，提供精准预报…", agent: "Mike", reply: "收到！团队已开始调研天气数据赛道，预计 2 分钟产出调研报告。" },
  },
  {
    title: "真实应用，不只是演示",
    desc: "构建一个可发布、可增长并可扩展的真实产品。所有刚需功能内置，包括用户登录、数据存储和 Stripe 支付。",
    mock: { user: "需要用户登录和数据持久化", agent: "Bob", reply: "已纳入架构蓝图：OAuth 登录 + 关系型数据库 + 迁移管理，全部内置。" },
  },
  {
    title: "商业工具包，尽在一处",
    desc: "在一个地方运行整个工作流程。进行市场调研、构建全栈应用、部署、优化 SEO、添加集成并跟踪结果。",
    mock: { user: "上线后怎么获得第一批用户？", agent: "Sarah", reply: "SEO 方案已生成：4 组关键词 + 7 个首期页面，交易型词优先收割。" },
  },
  {
    title: "获得付费客户和收入",
    desc: "把想法变成用户愿意付费的产品。借助全栈业务能力，Atoms 负责发布、托管和日常运营，让你更快实现收入。",
    mock: { user: "如何设计定价？", agent: "Emma", reply: "建议免费增值模式：免费版建立习惯，付费版解锁高级能力与更大额度。" },
  },
  {
    title: "始终拥有完整所有权",
    desc: "随时导出代码并同步到 GitHub。在你的业务增长时，保持对项目的完全控制。",
    mock: { user: "我能导出所有产物吗？", agent: "Mike", reply: "当然。调研、PRD、蓝图等全部产物归你所有，可随时查看与导出。" },
  },
];

function FeatureShowcase({ onTry }: { onTry: () => void }) {
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => setActive((v) => (v + 1) % FEATURES.length), 5000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, []);

  const f = FEATURES[active];
  return (
    <section className="py-20 px-5">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          调研、设计、编程、
          <br />
          增长，尽在一处
        </h2>
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="flex flex-col gap-2">
            {FEATURES.map((item, i) => (
              <button
                key={item.title}
                onClick={() => setActive(i)}
                className={`text-left rounded-2xl px-5 py-4 transition ${
                  i === active ? "bg-white shadow-sm border border-neutral-200" : "hover:bg-neutral-100"
                }`}
              >
                <div className="font-bold">{item.title}</div>
                {i === active && <p className="mt-2 text-sm text-neutral-500 leading-relaxed">{item.desc}</p>}
              </button>
            ))}
            <button
              onClick={onTry}
              className="mt-3 self-start px-6 py-2.5 rounded-full bg-[#2E53F6] text-white text-sm font-medium hover:bg-[#1f3fd1] transition"
            >
              免费试用
            </button>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-sky-200 via-teal-100 to-amber-100 p-6 sm:p-10 flex items-center">
            <div className="w-full rounded-2xl bg-white/95 shadow-xl p-6 min-h-64 flex flex-col">
              <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-neutral-100 px-4 py-2.5 text-sm">
                {f.mock.user}
              </div>
              <div className="mt-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#2E53F6] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {f.mock.agent[0]}
                </div>
                <div className="rounded-2xl rounded-tl-sm bg-blue-50 border border-blue-100 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-[#2E53F6] mr-1.5">{f.mock.agent}</span>
                  {f.mock.reply}
                </div>
              </div>
              <div className="mt-auto pt-6 flex items-center gap-2 text-neutral-300 text-xs">
                <div className="flex-1 h-9 rounded-full border border-neutral-200" />
                <div className="w-9 h-9 rounded-full bg-[#2E53F6] flex items-center justify-center">
                  <ArrowUp className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ToolkitCard({ icon, title, desc, to }: { icon: string; title: string; desc: string; to: string }) {
  const navigate = useNavigate();
  return (
    <div className="rounded-3xl bg-[#FBFBF9] border border-neutral-200 p-7 hover:shadow-md transition flex flex-col">
      <div className="text-3xl">{icon}</div>
      <div className="mt-4 font-bold text-lg">{title}</div>
      <p className="mt-2 text-sm text-neutral-500 leading-relaxed flex-1">{desc}</p>
      <button
        onClick={() => navigate(to)}
        className="mt-5 self-start text-sm font-medium text-[#2E53F6] hover:underline flex items-center gap-1"
      >
        立即尝试 <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

const STORIES = [
  { name: "Sal", region: "美国", quote: "我经营一家窗户清洁业务，过去依赖多个应用来完成工作。我构建了一个将预约估价、日程安排和客户文件集中在一个地方的应用。" },
  { name: "Mei", region: "新加坡", quote: "没有任何编程背景，我用一个周末做出了手作饰品商城，第一个月就有了 40 个真实订单。" },
  { name: "Lucas", region: "巴西", quote: "AI 团队帮我完成了从市场调研到 SEO 的全部工作，我只需要做决策。上线两周获得了 300 个注册用户。" },
];

function SuccessStories() {
  const [idx, setIdx] = useState(0);
  const s = STORIES[idx];
  return (
    <section className="py-20 px-5">
      <div className="mx-auto max-w-4xl text-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          遍及<span className="text-[#2E53F6]">世界</span>的成功故事
        </h2>
        <div className="mt-10 rounded-3xl bg-white border border-neutral-200 p-10 shadow-sm min-h-56 flex flex-col justify-center">
          <p className="text-lg leading-relaxed text-neutral-700">“{s.quote}”</p>
          <div className="mt-6 font-bold">{s.name} <span className="ml-1 text-sm font-normal text-neutral-400">{s.region}</span></div>
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {STORIES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`故事 ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === idx ? "w-8 bg-[#2E53F6]" : "w-2 bg-neutral-300 hover:bg-neutral-400"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
