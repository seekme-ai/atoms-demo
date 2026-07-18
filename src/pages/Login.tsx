import { useEffect } from "react";
import { useNavigate } from "react-router";
import { AtomsLogo } from "@/components/SiteNavbar";
import { AgentAvatar } from "@/components/AgentAvatar";
import { AGENT_LIST } from "@contracts/agents";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";

function getOAuthUrl() {
  const kimiAuthUrl = import.meta.env.VITE_KIMI_AUTH_URL;
  const appID = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${kimiAuthUrl}/api/oauth/authorize`);
  url.searchParams.set("client_id", appID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "profile");
  url.searchParams.set("state", state);

  return url.toString();
}

export default function Login() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const utils = trpc.useUtils();
  const demoMut = trpc.demo.login.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
      navigate("/");
    },
  });

  useEffect(() => {
    if (!isLoading && user) navigate("/");
  }, [isLoading, user, navigate]);

  return (
    <div className="min-h-screen bg-[#FBFBF9] flex flex-col items-center justify-center px-5">
      <div className="mb-8 scale-125">
        <AtomsLogo />
      </div>
      <div className="flex justify-center -space-x-2 mb-8">
        {AGENT_LIST.slice(0, 8).map((a) => (
          <AgentAvatar key={a.key} agentKey={a.key} size={36} className="ring-2 ring-[#FBFBF9]" />
        ))}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-center">登录 / 注册 Atoms</h1>
      <p className="mt-2 text-sm text-neutral-500 text-center max-w-sm">
        一个账号即可拥有完整的 AI 团队：调研、产品、架构、工程、SEO、数据与投放。
      </p>
      <button
        className="mt-8 px-8 py-3 rounded-full bg-[#2E53F6] text-white font-semibold hover:bg-[#1f3fd1] transition shadow-lg shadow-blue-200"
        onClick={() => {
          window.location.href = getOAuthUrl();
        }}
      >
        使用 Kimi 账号继续
      </button>
      <div className="mt-6 flex items-center gap-3 text-xs text-neutral-300 w-64">
        <div className="flex-1 h-px bg-neutral-200" />
        或
        <div className="flex-1 h-px bg-neutral-200" />
      </div>
      <button
        className="mt-4 px-8 py-2.5 rounded-full bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition disabled:opacity-50"
        disabled={demoMut.isPending}
        onClick={() => demoMut.mutate()}
      >
        {demoMut.isPending ? "正在进入…" : "演示账号一键体验"}
      </button>
      <p className="mt-2 text-xs text-neutral-400">演示账号数据公开共享，正式使用请登录个人账号</p>
      <button
        onClick={() => navigate("/")}
        className="mt-4 text-sm text-neutral-400 hover:text-neutral-600 transition"
      >
        返回首页
      </button>
    </div>
  );
}
