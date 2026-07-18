import { useState } from "react";
import { Swords, Trophy, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { trpc } from "@/providers/trpc";

export default function Compete() {
  const [prompt, setPrompt] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const utils = trpc.useUtils();

  const { data: history } = trpc.compete.list.useQuery();
  const { data: detail, refetch: refetchDetail } = trpc.compete.get.useQuery(
    { id: activeId ?? -1 },
    { enabled: activeId !== null },
  );

  const runMut = trpc.compete.run.useMutation({
    onSuccess: ({ competitionId }) => {
      setActiveId(competitionId);
      setPrompt("");
      utils.compete.list.invalidate();
    },
  });
  const pickMut = trpc.compete.pick.useMutation({
    onSuccess: () => {
      refetchDetail();
      utils.compete.list.invalidate();
    },
  });
  const removeMut = trpc.compete.remove.useMutation({
    onSuccess: () => {
      setActiveId(null);
      utils.compete.list.invalidate();
    },
  });

  const run = () => {
    if (prompt.trim().length < 4 || runMut.isPending) return;
    runMut.mutate({ prompt: prompt.trim() });
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#2E53F6] text-white flex items-center justify-center">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">竞赛模式</h1>
            <p className="text-sm text-neutral-500">同一个 prompt，在多个“模型风格”上同时运行，即刻获得最佳版本。</p>
          </div>
        </div>

        {/* 输入 */}
        <div className="mt-6 rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm focus-within:shadow-md transition">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                run();
              }
            }}
            rows={2}
            placeholder="输入你的产品想法，例如：创建一个帮助独立开发者追踪订阅收入的工具…"
            className="w-full resize-none outline-none text-[15px] placeholder:text-neutral-400 bg-transparent"
          />
          <div className="flex justify-end mt-2">
            <button
              onClick={run}
              disabled={prompt.trim().length < 4 || runMut.isPending}
              className="px-5 py-2 rounded-full bg-[#2E53F6] text-white text-sm font-medium hover:bg-[#1f3fd1] transition disabled:opacity-40"
            >
              {runMut.isPending ? "竞赛进行中…" : "开始竞赛"}
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          {/* 历史 */}
          <div className="lg:col-span-1 rounded-3xl bg-white border border-neutral-200 p-4">
            <div className="text-sm font-bold mb-3">历史竞赛</div>
            {!history?.length ? (
              <p className="text-xs text-neutral-400 py-6 text-center">暂无记录</p>
            ) : (
              <div className="space-y-1.5">
                {history.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={`group w-full text-left rounded-xl px-3 py-2.5 cursor-pointer transition ${
                      activeId === c.id ? "bg-blue-50" : "hover:bg-neutral-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs line-clamp-2 flex-1">{c.prompt}</div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeMut.mutate({ id: c.id });
                        }}
                        className="opacity-0 group-hover:opacity-100 transition p-1 rounded-full hover:bg-red-50 hover:text-red-500 shrink-0"
                        aria-label="删除"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 text-[10px] text-neutral-400 flex items-center gap-1.5">
                      {new Date(c.createdAt).toLocaleDateString("zh-CN")}
                      {c.winnerId && (
                        <span className="text-amber-500 flex items-center gap-0.5">
                          <Trophy className="w-3 h-3" /> 已选出
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 结果 */}
          <div className="lg:col-span-3">
            {activeId === null || !detail ? (
              <div className="rounded-3xl border border-dashed border-neutral-300 py-24 text-center text-sm text-neutral-400">
                输入一个想法开始第一轮竞赛 ⚔️
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {detail.candidates.map((c, rank) => {
                  const scores = JSON.parse(c.scores) as { clarity: number; appeal: number; conversion: number };
                  const isWinner = detail.competition.winnerId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-3xl bg-white border p-6 flex flex-col transition ${
                        isWinner ? "border-amber-400 shadow-lg shadow-amber-100" : "border-neutral-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-400">{c.model}</span>
                        {isWinner ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-500">
                            <Trophy className="w-3.5 h-3.5" /> 获胜方案
                          </span>
                        ) : (
                          rank === 0 && <span className="text-xs font-bold text-[#2E53F6]">综合最高分</span>
                        )}
                      </div>
                      <div className="mt-4 font-extrabold text-lg leading-snug">{c.headline}</div>
                      <p className="mt-2 text-sm text-neutral-500 leading-relaxed flex-1">{c.subheadline}</p>
                      <div className="mt-4 inline-flex self-start px-4 py-1.5 rounded-full bg-neutral-900 text-white text-xs font-medium">
                        {c.cta}
                      </div>
                      <div className="mt-5 space-y-1.5 text-xs">
                        {(
                          [
                            ["表达清晰度", scores.clarity],
                            ["吸引力", scores.appeal],
                            ["转化潜力", scores.conversion],
                          ] as const
                        ).map(([label, v]) => (
                          <div key={label} className="flex items-center gap-2">
                            <span className="w-16 text-neutral-400">{label}</span>
                            <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                              <div className="h-full bg-[#2E53F6] rounded-full" style={{ width: `${v}%` }} />
                            </div>
                            <span className="w-7 text-right font-semibold">{v}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-sm font-extrabold">
                          综合 <span className="text-[#2E53F6]">{c.totalScore}</span>
                        </span>
                        {!isWinner && (
                          <button
                            onClick={() => pickMut.mutate({ id: detail.competition.id, candidateId: c.id })}
                            disabled={pickMut.isPending}
                            className="text-xs font-medium text-[#2E53F6] hover:underline disabled:opacity-40"
                          >
                            选为获胜方案
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
