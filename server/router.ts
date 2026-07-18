import { authRouter } from "./auth-router.js";
import { competeRouter } from "./compete-router.js";
import { createRouter, publicQuery } from "./middleware.js";
import { demoRouter } from "./demo-router.js";
import { projectRouter } from "./project-router.js";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  demo: demoRouter,
  project: projectRouter,
  compete: competeRouter,
});

export type AppRouter = typeof appRouter;
