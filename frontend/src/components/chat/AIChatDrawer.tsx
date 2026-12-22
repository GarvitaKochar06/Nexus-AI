"use client";
import { Library } from "./Library";

export function AIChatDrawer({isOpen,onClose}: {isOpen:boolean, onClose:()=>void, credits:number}) {
  if (!isOpen) return null;
  return <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
    <aside role="dialog" aria-label="AI Assistant" onClick={e=>e.stopPropagation()}
      className="w-full max-w-4xl bg-slate-950 overflow-auto p-6">
      <button autoFocus onClick={onClose} className="float-right text-slate-200">Close ×</button>
      <Library title="AI Assistant"/>
    </aside>
  </div>;
}
