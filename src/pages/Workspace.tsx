import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, ArrowUp, Check, FileText, ListTodo, LayoutGrid } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AgentAvatar } from "@/components/AgentAvatar";
import { Markdown } from "@/components/Markdown";
import { trpc } from "@/providers/trpc";
import { AGENTS, ARTIFACT_TYPE_LABEL, PIPELINE, type AgentKey } from "@contracts/agents";
import { STATUS_LABEL } from "@/pages/Dashboard";

export default function Workspace() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [tab, setTab] = useState<"artifacts" | "tasks">("artifacts");
  const [activeArtifact, setActiveArtifact] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, refetch } = trpc.project.get.useQuery(
    { id: projectId },
    { enabled: Number.isFinite(projectId) },
  );

  const advanceMut = trpc.project.advance.useMutation({
    onSuccess: () => refetch(),
    onError: () => refetch(),
  });
  const approveMut = trpc.project.approve.useMutation({ onSuccess: () => refetch() });
  const chatMut = trpc.project.chat.useMutation({
    onSuccess: () => {
      setInput("");
      refetch();
    },
  });
  const taskMut = trpc.project.updateTask.useMutation({ onSuccess: () => refetch() });

  const project = data?.project;
  const working = advanceMut.isPending;

  // 自动推进流水线
  useEffect(() => {
    if (!project) return;
    if ((project.status === "running" || project.status === "building") && !working) {
      const t = setTimeout(() => advanceMut.mutate({ id: projectId }), 2000);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.status, project?.currentStep, working]);

  // 新消息滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, working]);

  // 默认选中最新产物
  useEffect(() => {
    if (data?.artifacts.length && activeArtifact === null) {
      setActiveArtifact(data.artifacts[data.artifacts.length - 1].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.artifacts.length]);

  if (!data || !project) {
    return (
      <AppShell>
        <div className="py-24 flex justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#2E53F6] animate-spin" />
        </div>
      </AppShell>
    );
  }

  const st = STATUS_LABEL[project.status];
  const nextAgent = PIPELINE[Math.min(project.currentStep, PIPELINE.length - 1)];
  const artifact = data.artifacts.find((a) => a.id === activeArtifact) ?? null;
  const doneTasks = data.tasks.filter((t) => t.status === "done").length;

  return (
    <AppShell>
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={() => navigate("/dashboard")}
          className="w-9 h-9 rounded-full border border-neutral-200 bg-white flex items-center justify-center hover:bg-neutral-50"
          aria-label="返回工作台"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-extrabold text-xl truncate">{project.name}</h1>
          <p className="text-xs text-neutral-400 truncate">{project.idea}</p>
        </div>
        <span className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full ${st.cls}`}>{st.label}</span>
      </div>

      {/* 进度条 */}
      <div className="mb-5 flex items-center gap-1.5">
        {PIPELINE.map((key, i) => {
          const done = i < project.currentStep;
          const activeNow = i === project.currentStep && (project.status === "running" || project.status === "building");
          return (
            <div key={key} className="flex-1 flex flex-col items-center gap-1.5" title={`${AGENTS[key].name} · ${AGENTS[key].role}`}>
              <div
                className={`h-1.5 w-full rounded-full transition-colors ${
                  done ? "bg-[#2E53F6]" : activeNow ? "bg-[#2E53F6]/50 animate-pulse" : "bg-neutral-200"
                }`}
              />
              <span className={`text-[10px] ${done || activeNow ? "text-neutral-700 font-medium" : "text-neutral-400"}`}>
                {AGENTS[key].name}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        {/* ── 对话流 ── */}
        <div className="lg:col-span-3 rounded-3xl bg-white border border-neutral-200 flex flex-col h-[calc(100vh-220px)] min-h-[480px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {data.messages.map((m) =>
              m.sender === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-neutral-900 text-white px-4 py-2.5 text-[15px] whitespace-pre-wrap">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-3">
                  <AgentAvatar agentKey={m.sender} size={34} />
                  <div className="max-w-[85%]">
                    <div className="text-xs text-neutral-400 mb-1">
                      <span className="font-semibold text-neutral-700">{AGENTS[m.sender as AgentKey]?.name ?? m.sender}</span>
                      {" · "}{AGENTS[m.sender as AgentKey]?.role ?? ""}
                    </div>
                    <div className="rounded-2xl rounded-tl-sm bg-neutral-100 px-4 py-2.5 text-[15px] leading-relaxed">
                      {m.content}
                    </div>
                  </div>
                </div>
              ),
            )}

            {/* 正在工作的打字指示 */}
            {working && (
              <div className="flex items-start gap-3">
                <AgentAvatar agentKey={nextAgent} size={34} />
                <div className="rounded-2xl rounded-tl-sm bg-neutral-100 px-4 py-3 flex items-center gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 rounded-full bg-neutral-400 animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                  <span className="ml-2 text-xs text-neutral-400">
                    {AGENTS[nextAgent]?.name} 正在工作…
                  </span>
                </div>
              </div>
            )}

            {/* 审批卡片 */}
            {project.status === "awaiting_approval" && (
              <div className="rounded-2xl border-2 border-[#2E53F6]/30 bg-blue-50/60 p-5">
                <div className="font-bold">Mike 请求你的批准</div>
                <p className="mt-1 text-sm text-neutral-600">
                  调研、PRD 与架构蓝图已就绪（见右侧产物面板）。批准后，Alex 将开始构建，Sarah / David / Adrian 将依次输出增长方案。
                </p>
                <button
                  onClick={() => approveMut.mutate({ id: projectId })}
                  disabled={approveMut.isPending}
                  className="mt-4 px-6 py-2.5 rounded-full bg-[#2E53F6] text-white text-sm font-medium hover:bg-[#1f3fd1] transition disabled:opacity-50 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> {approveMut.isPending ? "批准中…" : "批准计划，开始构建"}
                </button>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* 输入区 */}
          <div className="border-t border-neutral-100 p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (input.trim() && !chatMut.isPending) chatMut.mutate({ id: projectId, content: input.trim() });
                  }
                }}
                rows={1}
                placeholder="向团队提问：定价、技术、市场、推广…"
                className="flex-1 resize-none rounded-2xl border border-neutral-200 px-4 py-2.5 text-[15px] outline-none focus:border-neutral-300 bg-transparent"
              />
              <button
                onClick={() => input.trim() && !chatMut.isPending && chatMut.mutate({ id: projectId, content: input.trim() })}
                disabled={!input.trim() || chatMut.isPending}
                className="w-10 h-10 rounded-full bg-[#2E53F6] text-white flex items-center justify-center hover:bg-[#1f3fd1] transition disabled:opacity-40"
                aria-label="发送"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ── 右侧面板 ── */}
        <div className="lg:col-span-2 rounded-3xl bg-white border border-neutral-200 h-[calc(100vh-220px)] min-h-[480px] flex flex-col">
          <div className="flex border-b border-neutral-100">
            {(
              [
                { key: "artifacts", label: `产物 (${data.artifacts.length})`, icon: FileText },
                { key: "tasks", label: `任务 (${doneTasks}/${data.tasks.length})`, icon: ListTodo },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-1.5 transition ${
                  tab === t.key ? "text-[#2E53F6] border-b-2 border-[#2E53F6]" : "text-neutral-400 hover:text-neutral-600"
                }`}
              >
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {tab === "artifacts" ? (
              data.artifacts.length === 0 ? (
                <PanelEmpty text="AI 员工产出的文档会显示在这里" />
              ) : (
                <div className="flex h-full">
                  <div className="w-40 shrink-0 border-r border-neutral-100 overflow-y-auto p-2 space-y-1">
                    {data.artifacts.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setActiveArtifact(a.id)}
                        className={`w-full text-left rounded-xl px-3 py-2.5 text-xs transition ${
                          activeArtifact === a.id ? "bg-blue-50 text-[#2E53F6] font-semibold" : "hover:bg-neutral-50"
                        }`}
                      >
                        <div className="truncate">{a.title}</div>
                        <div className="mt-0.5 text-[10px] text-neutral-400">
                          {ARTIFACT_TYPE_LABEL[a.type] ?? a.type} · {AGENTS[a.createdBy as AgentKey]?.name}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 overflow-y-auto p-5">
                    {artifact ? (
                      <Markdown content={artifact.content} />
                    ) : (
                      <PanelEmpty text="选择左侧产物查看" />
                    )}
                  </div>
                </div>
              )
            ) : data.tasks.length === 0 ? (
              <PanelEmpty text="构建任务会在 Alex 开工后出现在这里" />
            ) : (
              <div className="p-4 space-y-2">
                {data.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 rounded-2xl border border-neutral-200 px-4 py-3"
                  >
                    <button
                      onClick={() =>
                        taskMut.mutate({
                          id: projectId,
                          taskId: t.id,
                          status: t.status === "done" ? "todo" : "done",
                        })
                      }
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition shrink-0 ${
                        t.status === "done" ? "bg-[#2E53F6] border-[#2E53F6]" : "border-neutral-300 hover:border-[#2E53F6]"
                      }`}
                      aria-label="切换任务状态"
                    >
                      {t.status === "done" && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                    <span className={`flex-1 text-sm ${t.status === "done" ? "line-through text-neutral-400" : ""}`}>
                      {t.title}
                    </span>
                    <AgentAvatar agentKey={t.owner} size={24} />
                  </div>
                ))}
                <div className="pt-2 flex items-center gap-2 text-xs text-neutral-400">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  构建进度 {doneTasks}/{data.tasks.length}
                  <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full bg-[#2E53F6] rounded-full transition-all"
                      style={{ width: `${data.tasks.length ? (doneTasks / data.tasks.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function PanelEmpty({ text }: { text: string }) {
  return <div className="h-full min-h-40 flex items-center justify-center text-sm text-neutral-400 p-6 text-center">{text}</div>;
}
