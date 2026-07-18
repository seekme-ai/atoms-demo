import { and, asc, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "./queries/connection.js";
import { artifacts, messages, projects, tasks } from "../db/schema.js";
import { authedQuery, createRouter } from "./middleware.js";
import { APPROVAL_AFTER_STEP } from "../contracts/agents.js";
import {
  analyzeIdea,
  chatReply,
  runAdrian,
  runAlex,
  runBob,
  runDavid,
  runEmma,
  runIris,
  runSarah,
  type IdeaContext,
} from "./agents/engine.js";

const STEP_RUNNERS = [runIris, runEmma, runBob, runAlex, runSarah, runDavid, runAdrian];

async function mustOwnProject(projectId: number, userId: number) {
  const db = getDb();
  const [p] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!p || p.userId !== userId) {
    throw new TRPCError({ code: "NOT_FOUND", message: "项目不存在" });
  }
  return p;
}

async function addMessage(projectId: number, sender: string, content: string) {
  await getDb().insert(messages).values({ projectId, sender, content });
}

export const projectRouter = createRouter({
  // 创建项目（核心主流程入口）
  create: authedQuery
    .input(
      z.object({
        idea: z.string().min(4, "想法描述至少 4 个字符").max(2000),
        template: z.string().max(64).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const idea = analyzeIdea(input.idea, input.template);
      const [result] = await db.insert(projects).values({
        userId: ctx.user.id,
        name: idea.name,
        idea: input.idea,
        template: input.template ?? "custom",
        status: "running",
        currentStep: 0,
      });
      const projectId = Number(result.insertId);
      await addMessage(projectId, "user", input.idea);
      await addMessage(
        projectId,
        "mike",
        `收到你的想法 👍 我是 Mike，这个项目的团队负责人。我已召集 Iris（调研）、Emma（产品）、Bob（架构）、Alex（工程）、Sarah（SEO）、David（数据）和 Adrian（投放）组成专项团队，项目代号「${idea.name}」。现在开始逐步推进，每一步的产物都会保存到右侧面板。`,
      );
      return { projectId };
    }),

  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db
      .select()
      .from(projects)
      .where(eq(projects.userId, ctx.user.id))
      .orderBy(desc(projects.updatedAt));
  }),

  get: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const project = await mustOwnProject(input.id, ctx.user.id);
      const [msgs, arts, tks] = await Promise.all([
        db.select().from(messages).where(eq(messages.projectId, input.id)).orderBy(asc(messages.id)),
        db.select().from(artifacts).where(eq(artifacts.projectId, input.id)).orderBy(asc(artifacts.id)),
        db.select().from(tasks).where(eq(tasks.projectId, input.id)).orderBy(asc(tasks.sortOrder)),
      ]);
      return { project, messages: msgs, artifacts: arts, tasks: tks };
    }),

  // 推进流水线一步
  advance: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await mustOwnProject(input.id, ctx.user.id);
      if (p.status === "awaiting_approval") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "等待你批准计划" });
      }
      if (p.status === "completed") {
        return { done: true as const };
      }
      const idea: IdeaContext = analyzeIdea(p.idea, p.template);
      const step = p.currentStep;
      if (step >= STEP_RUNNERS.length) return { done: true as const };

      const out = STEP_RUNNERS[step](idea);
      await addMessage(p.id, out.agent, out.message);
      if (out.artifact) {
        await db.insert(artifacts).values({
          projectId: p.id,
          type: out.artifact.type,
          title: out.artifact.title,
          content: out.artifact.content,
          createdBy: out.agent,
        });
      }
      if (out.tasks) {
        await db.insert(tasks).values(
          out.tasks.map((t, i) => ({ projectId: p.id, title: t.title, owner: t.owner, sortOrder: i })),
        );
      }

      const nextStep = step + 1;
      const isFinal = nextStep >= STEP_RUNNERS.length;
      // 构建阶段：每推进一步完成看板任务；最后一步全部收尾
      if (p.status === "building") {
        if (isFinal) {
          await db
            .update(tasks)
            .set({ status: "done" })
            .where(and(eq(tasks.projectId, p.id), eq(tasks.status, "todo")));
          await addMessage(p.id, "alex", "全部构建任务已完成 ✅ 应用已通过冒烟测试并部署上线。");
        } else {
          const [nextTask] = await db
            .select()
            .from(tasks)
            .where(and(eq(tasks.projectId, p.id), eq(tasks.status, "todo")))
            .orderBy(asc(tasks.sortOrder))
            .limit(1);
          if (nextTask) {
            await db.update(tasks).set({ status: "done" }).where(eq(tasks.id, nextTask.id));
            await addMessage(p.id, "alex", `看板更新：「${nextTask.title}」已完成 ✅`);
          }
        }
      }

      let status: "running" | "awaiting_approval" | "building" | "completed" = p.status;
      if (p.status === "running" && step === APPROVAL_AFTER_STEP) {
        status = "awaiting_approval";
        await addMessage(
          p.id,
          "mike",
          `调研、PRD 与架构蓝图已全部就绪 📦 按计划，接下来 Alex 将开始构建，随后 Sarah、David、Adrian 依次输出增长方案。**请批准这个计划**，批准后我会立即安排开工。`,
        );
      } else if (nextStep >= STEP_RUNNERS.length) {
        status = "completed";
        await addMessage(
          p.id,
          "mike",
          `🎉 「${idea.name}」全流程完成！团队共产出 6 份产物（调研 / PRD / 蓝图 / SEO / 数据 / 投放）和完整的构建看板。你可以继续在下方与我或任何一位 AI 员工讨论下一步，例如定价、技术细节或获客策略。`,
        );
      }
      await db
        .update(projects)
        .set({ currentStep: nextStep, status })
        .where(eq(projects.id, p.id));
      return { done: false as const };
    }),

  // 批准计划，进入构建阶段
  approve: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await mustOwnProject(input.id, ctx.user.id);
      if (p.status !== "awaiting_approval") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "当前不在审批状态" });
      }
      await db.update(projects).set({ status: "building" }).where(eq(projects.id, p.id));
      await addMessage(p.id, "user", "批准计划，开始构建 👍");
      await addMessage(p.id, "mike", "计划已批准 ✅ 我通知 Alex 立即开工，构建进度会实时同步到任务看板。");
      return { ok: true as const };
    }),

  // 自由对话
  chat: authedQuery
    .input(z.object({ id: z.number(), content: z.string().min(1).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      const p = await mustOwnProject(input.id, ctx.user.id);
      await addMessage(p.id, "user", input.content);
      const idea = analyzeIdea(p.idea, p.template);
      const reply = chatReply(idea, input.content);
      await addMessage(p.id, reply.agent, reply.message);
      return { ok: true as const };
    }),

  updateTask: authedQuery
    .input(z.object({ id: z.number(), taskId: z.number(), status: z.enum(["todo", "doing", "done"]) }))
    .mutation(async ({ ctx, input }) => {
      await mustOwnProject(input.id, ctx.user.id);
      await getDb().update(tasks).set({ status: input.status }).where(eq(tasks.id, input.taskId));
      return { ok: true as const };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await mustOwnProject(input.id, ctx.user.id);
      const db = getDb();
      await db.delete(tasks).where(eq(tasks.projectId, input.id));
      await db.delete(artifacts).where(eq(artifacts.projectId, input.id));
      await db.delete(messages).where(eq(messages.projectId, input.id));
      await db.delete(projects).where(eq(projects.id, input.id));
      return { ok: true as const };
    }),
});
