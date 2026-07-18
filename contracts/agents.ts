// AI 员工团队定义 —— 前端与后端共用
export type AgentKey =
  | "mike"
  | "iris"
  | "emma"
  | "bob"
  | "alex"
  | "sarah"
  | "david"
  | "adrian";

export interface AgentDef {
  key: AgentKey;
  name: string;
  role: string;
  roleEn: string;
  color: string; // 头像背景色
  intro: string;
}

export const AGENTS: Record<AgentKey, AgentDef> = {
  mike: {
    key: "mike",
    name: "Mike",
    role: "团队负责人",
    roleEn: "Team Leader",
    color: "#F59E0B",
    intro: "端到端运行计划，协调 agents，并请求你的批准。",
  },
  iris: {
    key: "iris",
    name: "Iris",
    role: "深度研究员",
    roleEn: "Deep Researcher",
    color: "#EC4899",
    intro: "通过 Deep Research 发现真实需求和细分市场。",
  },
  emma: {
    key: "emma",
    name: "Emma",
    role: "产品经理",
    roleEn: "Product Manager",
    color: "#8B5CF6",
    intro: "将你的想法转化为明确的规格和范围。",
  },
  bob: {
    key: "bob",
    name: "Bob",
    role: "架构师",
    roleEn: "Architect",
    color: "#6366F1",
    intro: "设计系统蓝图，使应用可扩展且可靠。",
  },
  alex: {
    key: "alex",
    name: "Alex",
    role: "工程师",
    roleEn: "Engineer",
    color: "#3B82F6",
    intro: "连接前端、后端、集成和部署，构建全栈应用。",
  },
  sarah: {
    key: "sarah",
    name: "Sarah",
    role: "SEO 专家",
    roleEn: "SEO Specialist",
    color: "#22C55E",
    intro: "快速推出 SEO 页面并自动化优化。",
  },
  david: {
    key: "david",
    name: "David",
    role: "数据分析师",
    roleEn: "Data Analyst",
    color: "#14B8A6",
    intro: "通过分析数据发现增长机会，呈现清晰洞察。",
  },
  adrian: {
    key: "adrian",
    name: "Adrian",
    role: "广告专家",
    roleEn: "Ads Specialist",
    color: "#F97316",
    intro: "自动运行广告系列创建、跟踪和优化。",
  },
};

export const AGENT_LIST = Object.values(AGENTS);

// 项目构建流水线：顺序执行的 agent 步骤
export const PIPELINE: AgentKey[] = [
  "iris",
  "emma",
  "bob",
  // 此处插入审批关卡（Mike 请求批准）
  "alex",
  "sarah",
  "david",
  "adrian",
];

export const APPROVAL_AFTER_STEP = 2; // bob 完成后进入审批

export const ARTIFACT_TYPE_LABEL: Record<string, string> = {
  research: "市场调研",
  prd: "产品需求文档",
  blueprint: "系统架构蓝图",
  seo: "SEO 增长方案",
  analytics: "数据分析计划",
  launch: "发布与投放计划",
  reply: "团队回复",
};
