import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  int,
  bigint,
  timestamp,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── Atoms: 项目 ─────────────────────────────────────────────────

export const projects = mysqlTable("projects", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => users.id),
  name: varchar("name", { length: 255 }).notNull(),
  idea: text("idea").notNull(),
  template: varchar("template", { length: 64 }).default("custom").notNull(),
  status: mysqlEnum("status", [
    "running",
    "awaiting_approval",
    "building",
    "completed",
  ])
    .default("running")
    .notNull(),
  // 当前执行到第几步（对应 AGENT_PIPELINE 的下标）
  currentStep: int("currentStep").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Project = typeof projects.$inferSelect;

// ── Atoms: 对话消息（用户 + AI 员工） ────────────────────────────

export const messages = mysqlTable("messages", {
  id: serial("id").primaryKey(),
  projectId: bigint("projectId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => projects.id),
  // user | agent key (mike/iris/emma/bob/alex/sarah/david/adrian) | system
  sender: varchar("sender", { length: 32 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;

// ── Atoms: 产物（调研报告 / PRD / 蓝图 / SEO 方案等） ─────────────

export const artifacts = mysqlTable("artifacts", {
  id: serial("id").primaryKey(),
  projectId: bigint("projectId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => projects.id),
  type: varchar("type", { length: 32 }).notNull(), // research | prd | blueprint | seo | analytics | launch | reply
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(), // markdown
  createdBy: varchar("createdBy", { length: 32 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Artifact = typeof artifacts.$inferSelect;

// ── Atoms: 构建任务看板 ─────────────────────────────────────────

export const tasks = mysqlTable("tasks", {
  id: serial("id").primaryKey(),
  projectId: bigint("projectId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => projects.id),
  title: varchar("title", { length: 255 }).notNull(),
  owner: varchar("owner", { length: 32 }).notNull(),
  status: mysqlEnum("status", ["todo", "doing", "done"])
    .default("todo")
    .notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;

// ── Atoms: 竞赛模式（延展能力） ──────────────────────────────────

export const competitions = mysqlTable("competitions", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => users.id),
  prompt: text("prompt").notNull(),
  winnerId: bigint("winnerId", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Competition = typeof competitions.$inferSelect;

export const candidates = mysqlTable("candidates", {
  id: serial("id").primaryKey(),
  competitionId: bigint("competitionId", { mode: "number", unsigned: true })
    .notNull()
    .references(() => competitions.id),
  model: varchar("model", { length: 64 }).notNull(), // 参赛“模型”风格
  headline: varchar("headline", { length: 255 }).notNull(),
  subheadline: varchar("subheadline", { length: 512 }).notNull(),
  cta: varchar("cta", { length: 128 }).notNull(),
  scores: text("scores").notNull(), // JSON: { clarity, appeal, conversion }
  totalScore: int("totalScore").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Candidate = typeof candidates.$inferSelect;
