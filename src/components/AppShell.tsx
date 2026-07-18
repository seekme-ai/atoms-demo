import { type ReactNode, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { AtomsLogo } from "@/components/SiteNavbar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut } from "lucide-react";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !user) navigate("/login");
  }, [isLoading, user, navigate]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-[#FBFBF9] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-neutral-300 border-t-[#2E53F6] animate-spin" />
      </div>
    );
  }

  const linkCls = (path: string) =>
    `px-3.5 py-1.5 rounded-full text-sm transition ${
      location.pathname.startsWith(path)
        ? "bg-neutral-900 text-white"
        : "hover:bg-neutral-100 text-neutral-600"
    }`;

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-neutral-900">
      <header className="sticky top-0 z-40 bg-[#FBFBF9]/85 backdrop-blur border-b border-neutral-200/60">
        <div className="mx-auto max-w-7xl px-5 h-14 flex items-center justify-between">
          <Link to="/" className="hover:opacity-80 transition">
            <AtomsLogo />
          </Link>
          <nav className="flex items-center gap-1">
            <Link to="/dashboard" className={linkCls("/dashboard")}>工作台</Link>
            <Link to="/compete" className={linkCls("/compete")}>竞赛模式</Link>
          </nav>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold focus:outline-none">
                {(user.name ?? "U").slice(0, 1).toUpperCase()}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <div className="px-3 py-2">
                <div className="text-sm font-medium truncate">{user.name ?? "用户"}</div>
                <div className="text-xs text-neutral-400 truncate">{user.email ?? ""}</div>
              </div>
              <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-600 focus:text-red-600">
                <LogOut className="mr-2 h-4 w-4" /> 退出登录
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8">{children}</main>
    </div>
  );
}
