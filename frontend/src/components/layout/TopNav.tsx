"use client";
import { Menu, MessageSquareText } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export function TopNav({openMenu,onOpenAIChat}: {
  openMenu:()=>void, onOpenAIChat:()=>void, credits?:number
}) {
  const {user}=useAuth();
  return <header className="h-16 border-b border-slate-800 bg-[#090D16] px-4 lg:px-8 flex items-center gap-4 sticky top-0 z-30 text-sm">
    <button aria-label="Open menu" onClick={openMenu} className="lg:hidden"><Menu size={20}/></button>
    <span className="flex-1 truncate text-slate-400">{user?.full_name || "Nexus AI"}</span>
    {!user && <Link href="/login">Sign in</Link>}
    <ThemeToggle/>
    <button className="flex items-center gap-2 rounded-md border border-slate-700 px-3 py-1.5 hover:bg-slate-800" onClick={onOpenAIChat}>
      <MessageSquareText size={16}/> Ask Nexus
    </button>
  </header>;
}
