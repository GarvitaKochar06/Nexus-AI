"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Brain,
  Sparkles,
  CalendarDays,
  Briefcase,
  FileText,
  Send,
  BookOpen,
  FolderKanban,
  Radar,
  ShieldCheck,
  CreditCard,
  Settings,
  ChevronRight,
  Database,
  LogOut
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  category?: string;
}

const NAV_ITEMS: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "AI Assistant", href: "/assistant", icon: Sparkles },
  { name: 'Resume review', href: '/resume', icon: FileText },
  { name: "CareerOS", href: "/career", icon: Briefcase },
  { name: "LifeOS Planner", href: "/lifeos", icon: CalendarDays },
  { name: "Second Brain", href: "/second-brain", icon: Brain },
  { name: "Learning Hub", href: "/learning", icon: BookOpen },
  { name: "Project Hub", href: "/projects", icon: FolderKanban },
  { name: "Opportunity Radar", href: "/radar", icon: Radar },
  { name: "Cyber Hub", href: "/cyber-hub", icon: ShieldCheck },
  { name: "Billing & Plans", href: "/billing", icon: CreditCard },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-56 shrink-0 border-r border-slate-800 bg-slate-950/80 backdrop-blur-xl flex flex-col h-dvh sticky top-0 z-40 select-none">
      <Link href="/" className="flex h-16 items-center px-6 gap-3 border-b border-slate-800 text-lg font-semibold tracking-tight">
        <span className="bg-cyan-500 text-slate-950 rounded-md px-2 font-serif italic">N</span>Nexus AI
      </Link>      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-all group ${isActive
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${isActive ? "text-cyan-200" : "text-slate-400 group-hover:text-slate-200"
                    }`}
                />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] uppercase font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-800">        {/* User Signout Button */}
        {user && (
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-[11px] text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 border border-transparent hover:border-rose-900/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out ({user.email})</span>
          </button>
        )}
      </div>
    </aside>
  );
}


