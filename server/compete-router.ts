import { asc, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "./queries/connection.js";
import { candidates, competitions } from "../db/schema.js";
import { authedQuery, createRouter } from "./middleware.js";
import { runCompetition } from "./agents/engine.js";

export const competeRouter = createRouter({
  // 运行一轮竞赛：同一 prompt 由 3 个“模型风格”生成候选方案
  run: authedQuery
    .input(z.object({ prompt: z.string().min(4).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [result] = await db.insert(competitions).values({
        userId: ctx.user.id,
        prompt: input.prompt,
      });
      const competitionId = Number(result.insertId);
      const results = runCompetition(input.prompt);
      await db.insert(candidates).values(
        results.map((r) => ({
          competitionId,
          model: r.model,
          headline: r.headline,
          subheadline: r.subheadline,
          cta: r.cta,
          scores: JSON.stringify(r.scores),
          totalScore: r.totalScore,
        })),
      );
      return { competitionId };
    }),

  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    return db
      .select()
      .from(competitions)
      .where(eq(competitions.userId, ctx.user.id))
      .orderBy(desc(competitions.createdAt));
  }),

  get: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [comp] = await db.select().from(competitions).where(eq(competitions.id, input.id));
      if (!comp || comp.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "竞赛不存在" });
      }
      const cands = await db
        .select()
        .from(candidates)
        .where(eq(candidates.competitionId, input.id))
        .orderBy(desc(candidates.totalScore), asc(candidates.id));
      return { competition: comp, candidates: cands };
    }),

  // 选定获胜方案
  pick: authedQuery
    .input(z.object({ id: z.number(), candidateId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [comp] = await db.select().from(competitions).where(eq(competitions.id, input.id));
      if (!comp || comp.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "竞赛不存在" });
      }
      const [cand] = await db.select().from(candidates).where(eq(candidates.id, input.candidateId));
      if (!cand || cand.competitionId !== input.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "候选方案不属于该竞赛" });
      }
      await db
        .update(competitions)
        .set({ winnerId: input.candidateId })
        .where(eq(competitions.id, input.id));
      return { ok: true as const };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [comp] = await db.select().from(competitions).where(eq(competitions.id, input.id));
      if (!comp || comp.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "竞赛不存在" });
      }
      await db.delete(candidates).where(eq(candidates.competitionId, input.id));
      await db.delete(competitions).where(eq(competitions.id, input.id));
      return { ok: true as const };
    }),
});
