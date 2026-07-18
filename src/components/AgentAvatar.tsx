import { AGENTS, type AgentKey } from "@contracts/agents";

export function AgentAvatar({
  agentKey,
  size = 40,
  className = "",
}: {
  agentKey: AgentKey | string;
  size?: number;
  className?: string;
}) {
  const agent = AGENTS[agentKey as AgentKey];
  const label = agent ? agent.name[0] : "A";
  const color = agent?.color ?? "#9CA3AF";
  return (
    <div
      className={`flex items-center justify-center rounded-full font-bold text-white shadow-sm select-none ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 30%, ${color}CC, ${color})`,
        fontSize: size * 0.45,
      }}
      title={agent ? `${agent.name} · ${agent.role}` : agentKey}
    >
      {label}
      <span className="sr-only">{agent?.name ?? agentKey}</span>
    </div>
  );
}
