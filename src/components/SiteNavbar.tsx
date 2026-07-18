import { Link, useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { ChevronDown } from "lucide-react";

export function AtomsLogo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-bold text-lg tracking-tight">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="2.6" fill="#2E53F6" />
        <ellipse cx="12" cy="12" rx="10" ry="4.2" stroke={dark ? "#fff" : "#111"} strokeWidth="1.6" transform="rotate(30 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4.2" stroke={dark ? "#fff" : "#111"} strokeWidth="1.6" transform="rotate(-30 12 12)" />
      </svg>
      Atoms
    </span>
  );
}

export function SiteNavbar() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#FBFBF9]/85 backdrop-blur border-b border-neutral-200/60">
      <div className="mx-auto max-w-6xl px-5 h-14 flex items-center justify-between">
        <Link to="/" className="hover:opacity-80 transition">
          <AtomsLogo />
        </Link>
        <nav className="hidden sm:flex items-center gap-1 text-sm">
          <button
            onClick={() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" })}
            className="px-3 py-1.5 rounded-full hover:bg-neutral-100 transition"
          >
            定价
          </button>
          <button
            onClick={() => document.getElementById("toolkit")?.scrollIntoView({ behavior: "smooth" })}
            className="px-3 py-1.5 rounded-full hover:bg-neutral-100 transition flex items-center gap-1"
          >
            资源 <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <Link to="/compete" className="px-3 py-1.5 rounded-full hover:bg-neutral-100 transition">
            竞赛模式
          </Link>
        </nav>
        <div className="flex items-center gap-2 text-sm">
          {isAuthenticated ? (
            <>
              <button
                onClick={() => navigate("/dashboard")}
                className="px-4 py-1.5 rounded-full bg-[#2E53F6] text-white font-medium hover:bg-[#1f3fd1] transition"
              >
                工作台
              </button>
              <div
                className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold"
                title={user?.name ?? "用户"}
              >
                {(user?.name ?? "U").slice(0, 1).toUpperCase()}
              </div>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate("/login")}
                className="px-4 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 transition font-medium"
              >
                登录
              </button>
              <button
                onClick={() => navigate("/login")}
                className="px-4 py-1.5 rounded-full bg-[#2E53F6] text-white font-medium hover:bg-[#1f3fd1] transition"
              >
                注册
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
