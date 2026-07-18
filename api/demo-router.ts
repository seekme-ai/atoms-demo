import * as cookie from "cookie";
import { Session } from "@contracts/constants";
import { getSessionCookieOptions } from "./lib/cookies";
import { env } from "./lib/env";
import { signSessionToken } from "./kimi/session";
import { upsertUser } from "./queries/users";
import { createRouter, publicQuery } from "./middleware";

const DEMO_UNION_ID = "atoms-demo-user";

export const demoRouter = createRouter({
  // 演示账号一键登录（无需 OAuth，便于快速体验完整流程）
  login: publicQuery.mutation(async ({ ctx }) => {
    await upsertUser({
      unionId: DEMO_UNION_ID,
      name: "演示用户",
      lastSignInAt: new Date(),
    });
    const token = await signSessionToken({
      unionId: DEMO_UNION_ID,
      clientId: env.appId,
    });
    const opts = getSessionCookieOptions(ctx.req.headers);
    ctx.resHeaders.append(
      "set-cookie",
      cookie.serialize(Session.cookieName, token, {
        httpOnly: opts.httpOnly,
        path: opts.path,
        sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
        secure: opts.secure,
        maxAge: Session.maxAgeMs / 1000,
      }),
    );
    return { ok: true as const };
  }),
});
