import { authRouter } from "./auth-router";
import { competeRouter } from "./compete-router";
import { createRouter, publicQuery } from "./middleware";
import { demoRouter } from "./demo-router";
import { projectRouter } from "./project-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  demo: demoRouter,
  project: projectRouter,
  compete: competeRouter,
});

export type AppRouter = typeof appRouter;
