import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { trpc } from "@/providers/trpc";

export const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  running: { label: "调研规划中", cls: "bg-amber-100 text-amber-700" },
  awaiting_approval: { label: "待你批准", cls: "bg-blue-100 text-blue-700" },
  building: { label: "构建中", cls: "bg-violet-100 text-violet-700" },
  completed: { label: "已完成", cls: "bg-green-100 text-green-700" },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [idea, setIdea] = useState("");
  const utils = trpc.useUtils();
  const { data: projects, isLoading } = trpc.project.list.useQuery();

  const createMut = trpc.project.create.useMutation({
    onSuccess: ({ projectId }) => navigate(`/project/${projectId}`),
  });
  const removeMut = trpc.project.remove.useMutation({
    onSuccess: () => utils.project.list.invalidate(),
  });

  const start = () => {
    if (idea.trim().length < 4 || createMut.isPending) return;
    createMut.mutate({ idea: idea.trim() });
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-extrabold tracking-tight">我的工作台</h1>
        <p className="mt-1 text-sm text-neutral-500">描述一个新想法，AI 团队将为你调研、规划、构建并制定增长方案。</p>

        {/* 新建项目 */}
        <div className="mt-6 rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm focus-within:shadow-md transition">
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
            placeholder="例如：创建一个面向自由职业者的报价与合同管理工具…"
            className="w-full resize-none outline-none text-[15px] placeholder:text-neutral-400 bg-transparent"
          />
          <div className="flex justify-end mt-2">
            <button
              onClick={start}
              disabled={idea.trim().length < 4 || createMut.isPending}
              className="px-5 py-2 rounded-full bg-[#2E53F6] text-white text-sm font-medium hover:bg-[#1f3fd1] transition disabled:opacity-40 flex items-center gap-1.5"
            >
              {createMut.isPending ? "创建中…" : "开始构建"} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {createMut.error && (
            <p className="mt-2 text-xs text-red-500">{createMut.error.message}</p>
          )}
        </div>

        {/* 项目列表 */}
        <div className="mt-8">
          {isLoading ? (
            <div className="py-16 flex justify-center">
              <div className="w-7 h-7 rounded-full border-2 border-neutral-300 border-t-[#2E53F6] animate-spin" />
            </div>
          ) : !projects?.length ? (
            <div className="py-16 text-center text-neutral-400 text-sm">
              还没有项目。在上方输入你的第一个想法吧 ✨
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {projects.map((p) => {
                const st = STATUS_LABEL[p.status] ?? STATUS_LABEL.running;
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/project/${p.id}`)}
                    className="group rounded-3xl bg-white border border-neutral-200 p-6 cursor-pointer hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-bold text-lg leading-snug">{p.name}</div>
                      <span className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-neutral-500 line-clamp-2">{p.idea}</p>
                    <div className="mt-4 flex items-center justify-between text-xs text-neutral-400">
                      <span>更新于 {new Date(p.updatedAt).toLocaleString("zh-CN")}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`确定删除项目「${p.name}」？该操作不可恢复。`)) {
                            removeMut.mutate({ id: p.id });
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 transition p-1.5 rounded-full hover:bg-red-50 hover:text-red-500"
                        aria-label="删除项目"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
